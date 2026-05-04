-- ============================================================
--  procedures.sql  –  PL/pgSQL Components
--  Triggers | Procedures | Functions | Cursors | Exceptions
--  Run AFTER schema.sql and seed.sql
-- ============================================================
SET search_path = hostel;

-- ══════════════════════════════════════════════════════════════
--  SECTION 1 – TRIGGERS
-- ══════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────
--  T1: Auto-update Room.occupancy & room_status
--      Fires AFTER INSERT / UPDATE / DELETE on Allocation
-- ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_fn_update_room_occupancy()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_room_id   INT;
    v_occupancy INT;
    v_capacity  INT;
BEGIN
    -- Determine which room was affected
    IF TG_OP = 'DELETE' THEN
        v_room_id := OLD.room_id;
    ELSE
        v_room_id := NEW.room_id;
    END IF;

    -- Count current active occupants
    SELECT COUNT(*) INTO v_occupancy
    FROM Allocation
    WHERE room_id = v_room_id AND alloc_status = 'Active';

    SELECT capacity INTO v_capacity
    FROM Room WHERE room_id = v_room_id;

    -- Guard: never exceed capacity
    IF TG_OP IN ('INSERT','UPDATE') AND NEW.alloc_status = 'Active'
       AND v_occupancy > v_capacity THEN
        RAISE EXCEPTION 'Room % is already at full capacity (%).', v_room_id, v_capacity
            USING ERRCODE = 'P0001';
    END IF;

    -- Update Room table
    UPDATE Room
    SET occupancy    = v_occupancy,
        room_status  = CASE
                         WHEN v_occupancy = 0         THEN 'Available'
                         WHEN v_occupancy < v_capacity THEN 'Available'
                         ELSE 'Full'
                       END
    WHERE room_id = v_room_id;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_update_room_occupancy
AFTER INSERT OR UPDATE OR DELETE ON Allocation
FOR EACH ROW EXECUTE FUNCTION trg_fn_update_room_occupancy();

-- ──────────────────────────────────────────────
--  T2: Prevent duplicate active allocation
--      Extra safety on top of partial unique index
-- ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_fn_check_single_active_alloc()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_count INT;
BEGIN
    IF NEW.alloc_status = 'Active' THEN
        SELECT COUNT(*) INTO v_count
        FROM Allocation
        WHERE student_id = NEW.student_id
          AND alloc_status = 'Active'
          AND allocation_id <> COALESCE(NEW.allocation_id, -1);

        IF v_count > 0 THEN
            RAISE EXCEPTION 'Student % already has an active room allocation.', NEW.student_id
                USING ERRCODE = 'P0002';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_single_active_alloc
BEFORE INSERT OR UPDATE ON Allocation
FOR EACH ROW EXECUTE FUNCTION trg_fn_check_single_active_alloc();

-- ──────────────────────────────────────────────
--  T3: Gender-hostel mismatch guard
-- ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_fn_check_gender_hostel()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_student_gender CHAR(1);
    v_hostel_type    CHAR(1);
BEGIN
    SELECT gender INTO v_student_gender FROM Student WHERE student_id = NEW.student_id;
    SELECT h.hostel_type INTO v_hostel_type
    FROM Room r JOIN Hostel h ON h.hostel_id = r.hostel_id
    WHERE r.room_id = NEW.room_id;

    IF v_student_gender <> v_hostel_type THEN
        RAISE EXCEPTION 'Gender mismatch: student gender=% but hostel type=%.', 
            v_student_gender, v_hostel_type
            USING ERRCODE = 'P0003';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_gender_hostel
BEFORE INSERT ON Allocation
FOR EACH ROW EXECUTE FUNCTION trg_fn_check_gender_hostel();

-- ──────────────────────────────────────────────
--  T4: Audit log trigger (generic, reused for 3 tables)
-- ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_fn_audit_log()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_record_id TEXT;
BEGIN
    -- Extract PK as text based on table
    CASE TG_TABLE_NAME
        WHEN 'allocation' THEN
            v_record_id := COALESCE(NEW.allocation_id, OLD.allocation_id)::TEXT;
        WHEN 'complaint' THEN
            v_record_id := COALESCE(NEW.complaint_id,  OLD.complaint_id)::TEXT;
        WHEN 'student' THEN
            v_record_id := COALESCE(NEW.student_id,    OLD.student_id);
        ELSE
            v_record_id := 'unknown';
    END CASE;

    INSERT INTO Audit_Log (table_name, operation, record_id, old_data, new_data)
    VALUES (
        TG_TABLE_NAME,
        TG_OP,
        v_record_id,
        CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
        CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_audit_allocation
AFTER INSERT OR UPDATE OR DELETE ON Allocation
FOR EACH ROW EXECUTE FUNCTION trg_fn_audit_log();

CREATE TRIGGER trg_audit_complaint
AFTER INSERT OR UPDATE OR DELETE ON Complaint
FOR EACH ROW EXECUTE FUNCTION trg_fn_audit_log();

CREATE TRIGGER trg_audit_student
AFTER INSERT OR UPDATE OR DELETE ON Student
FOR EACH ROW EXECUTE FUNCTION trg_fn_audit_log();

-- ──────────────────────────────────────────────
--  T5: Auto-stamp resolution_date when complaint resolved
-- ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_fn_complaint_resolved()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.comp_status IN ('Resolved','Closed')
       AND OLD.comp_status NOT IN ('Resolved','Closed') THEN
        NEW.resolution_date := now();
        -- free up the staff member
        IF NEW.assigned_staff_id IS NOT NULL THEN
            UPDATE Staff SET is_available = TRUE
            WHERE staff_id = NEW.assigned_staff_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_complaint_resolved
BEFORE UPDATE ON Complaint
FOR EACH ROW EXECUTE FUNCTION trg_fn_complaint_resolved();


-- ══════════════════════════════════════════════════════════════
--  SECTION 2 – STORED PROCEDURES
-- ══════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────
--  P1: BULK ROOM ALLOCATION PROCEDURE
--      Rule:  ORDER BY mother_name ASC, cgpa DESC
--             Round-robin across hostel blocks (same gender)
-- ──────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE sp_bulk_allocate_rooms(
    p_gender CHAR(1)         -- 'M' or 'F'
)
LANGUAGE plpgsql AS $$
DECLARE
    -- Cursor: unallocated students in priority order
    cur_students CURSOR FOR
        SELECT student_id, full_name, mother_name, cgpa, gender
        FROM   vw_unallocated_students
        WHERE  gender = p_gender
        ORDER  BY mother_name ASC, cgpa DESC;

    -- Cursor: available rooms in round-robin hostel order
    cur_rooms CURSOR FOR
        SELECT r.room_id, r.hostel_id, r.room_number,
               r.capacity, r.occupancy,
               h.hostel_name
        FROM   Room r
        JOIN   Hostel h ON h.hostel_id = r.hostel_id
        WHERE  h.hostel_type = p_gender
          AND  r.room_status = 'Available'
        ORDER  BY h.hostel_id ASC,        -- rotate blocks
                  r.floor_no  ASC,
                  r.room_number ASC;

    v_student     RECORD;
    v_room        RECORD;
    v_alloc_count INT := 0;
    v_skip_count  INT := 0;

    -- We'll build an array of available room IDs for round-robin
    v_room_ids    INT[];
    v_room_idx    INT := 1;
    v_total_rooms INT;
    v_room_id     INT;
    v_occupancy   INT;
    v_capacity    INT;
BEGIN
    RAISE NOTICE '=== Starting bulk allocation for gender: % ===', p_gender;

    -- Collect all available room IDs, interleaved across hostels (round-robin)
    -- Strategy: zip rooms from each hostel alternately
    SELECT ARRAY(
        SELECT r.room_id
        FROM Room r
        JOIN Hostel h ON h.hostel_id = r.hostel_id
        WHERE h.hostel_type = p_gender
          AND r.room_status  = 'Available'
        ORDER BY r.hostel_id ASC, r.floor_no ASC, r.room_number ASC
    ) INTO v_room_ids;

    v_total_rooms := array_length(v_room_ids, 1);

    IF v_total_rooms IS NULL OR v_total_rooms = 0 THEN
        RAISE NOTICE 'No available rooms for gender %.', p_gender;
        RETURN;
    END IF;

    -- Iterate students in priority order using cursor
    OPEN cur_students;
    LOOP
        FETCH cur_students INTO v_student;
        EXIT WHEN NOT FOUND;

        -- Find next room with available space (wrap-around on full rooms)
        DECLARE
            v_found BOOLEAN := FALSE;
            v_tries INT     := 0;
        BEGIN
            WHILE NOT v_found AND v_tries < v_total_rooms LOOP
                v_room_id := v_room_ids[v_room_idx];

                SELECT occupancy, capacity
                INTO   v_occupancy, v_capacity
                FROM   Room WHERE room_id = v_room_id;

                IF v_occupancy < v_capacity THEN
                    v_found := TRUE;
                ELSE
                    -- This room is full, advance index
                    v_room_idx := (v_room_idx % v_total_rooms) + 1;
                    v_tries    := v_tries + 1;
                END IF;
            END LOOP;

            IF NOT v_found THEN
                RAISE NOTICE 'No room available for student %. Skipping.', v_student.student_id;
                v_skip_count := v_skip_count + 1;
                CONTINUE;
            END IF;

            -- Insert allocation
            INSERT INTO Allocation (student_id, room_id, alloc_status)
            VALUES (v_student.student_id, v_room_id, 'Active');

            RAISE NOTICE 'Allocated student % (%) to room_id=%',
                v_student.full_name, v_student.mother_name, v_room_id;

            v_alloc_count := v_alloc_count + 1;

            -- Advance room index (round-robin)
            v_room_idx := (v_room_idx % v_total_rooms) + 1;
        END;
    END LOOP;
    CLOSE cur_students;

    RAISE NOTICE '=== Allocation complete. Allocated: %, Skipped: % ===',
        v_alloc_count, v_skip_count;
END;
$$;

-- ──────────────────────────────────────────────
--  P2: TRANSFER STUDENT between rooms
-- ──────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE sp_transfer_student(
    p_student_id  CHAR(13),
    p_new_room_id INT
)
LANGUAGE plpgsql AS $$
DECLARE
    v_old_alloc_id  INT;
    v_old_room_id   INT;
BEGIN
    -- Get current active allocation
    SELECT allocation_id, room_id
    INTO   v_old_alloc_id, v_old_room_id
    FROM   Allocation
    WHERE  student_id  = p_student_id
      AND  alloc_status = 'Active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No active allocation found for student %.', p_student_id
            USING ERRCODE = 'P0004';
    END IF;

    -- Same room? No-op
    IF v_old_room_id = p_new_room_id THEN
        RAISE NOTICE 'Student % is already in room %.', p_student_id, p_new_room_id;
        RETURN;
    END IF;

    -- Wrap in savepoint for partial rollback safety
    BEGIN
        -- Mark old allocation as Transferred
        UPDATE Allocation
        SET alloc_status = 'Transferred',
            vacate_date  = CURRENT_DATE
        WHERE allocation_id = v_old_alloc_id;

        -- Create new allocation
        INSERT INTO Allocation (student_id, room_id, alloc_status)
        VALUES (p_student_id, p_new_room_id, 'Active');

        RAISE NOTICE 'Student % transferred from room % to room %.',
            p_student_id, v_old_room_id, p_new_room_id;
    EXCEPTION WHEN OTHERS THEN
        RAISE EXCEPTION 'Transfer failed: %', SQLERRM;
    END;
END;
$$;

-- ──────────────────────────────────────────────
--  P3: VACATE student (checkout)
-- ──────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE sp_vacate_student(
    p_student_id CHAR(13)
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE Allocation
    SET alloc_status = 'Vacated',
        vacate_date  = CURRENT_DATE
    WHERE student_id  = p_student_id
      AND alloc_status = 'Active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No active allocation for student %.', p_student_id
            USING ERRCODE = 'P0004';
    END IF;

    RAISE NOTICE 'Student % successfully vacated.', p_student_id;
END;
$$;

-- ──────────────────────────────────────────────
--  P4: REGISTER COMPLAINT
-- ──────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE sp_register_complaint(
    p_student_id     CHAR(13),
    p_complaint_type VARCHAR(20),
    p_description    TEXT
)
LANGUAGE plpgsql AS $$
DECLARE
    v_room_id INT;
BEGIN
    -- Get student's current room
    SELECT room_id INTO v_room_id
    FROM   Allocation
    WHERE  student_id  = p_student_id
      AND  alloc_status = 'Active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student % has no active allocation. Cannot file complaint.', p_student_id
            USING ERRCODE = 'P0005';
    END IF;

    INSERT INTO Complaint (student_id, room_id, complaint_type, description)
    VALUES (p_student_id, v_room_id, p_complaint_type, p_description);

    RAISE NOTICE 'Complaint registered for student % in room %.', p_student_id, v_room_id;
END;
$$;

-- ──────────────────────────────────────────────
--  P5: ASSIGN STAFF to complaint
-- ──────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE sp_assign_staff_to_complaint(
    p_complaint_id INT,
    p_staff_id     INT
)
LANGUAGE plpgsql AS $$
DECLARE
    v_available BOOLEAN;
BEGIN
    SELECT is_available INTO v_available FROM Staff WHERE staff_id = p_staff_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Staff % not found.', p_staff_id USING ERRCODE = 'P0006';
    END IF;

    IF NOT v_available THEN
        RAISE EXCEPTION 'Staff % is currently unavailable.', p_staff_id
            USING ERRCODE = 'P0007';
    END IF;

    UPDATE Complaint
    SET assigned_staff_id = p_staff_id,
        comp_status       = 'Assigned'
    WHERE complaint_id = p_complaint_id;

    -- Mark staff as busy
    UPDATE Staff SET is_available = FALSE WHERE staff_id = p_staff_id;

    RAISE NOTICE 'Staff % assigned to complaint %.', p_staff_id, p_complaint_id;
END;
$$;


-- ══════════════════════════════════════════════════════════════
--  SECTION 3 – FUNCTIONS  (return values, used in queries)
-- ══════════════════════════════════════════════════════════════

-- F1: Count available beds in a hostel
CREATE OR REPLACE FUNCTION fn_available_beds(p_hostel_id INT)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE v_count INT;
BEGIN
    SELECT COALESCE(SUM(capacity - occupancy), 0)
    INTO   v_count
    FROM   Room
    WHERE  hostel_id   = p_hostel_id
      AND  room_status <> 'Under Maintenance';
    RETURN v_count;
END;
$$;

-- F2: Count unresolved complaints in a hostel
CREATE OR REPLACE FUNCTION fn_open_complaints(p_hostel_id INT)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE v_count INT;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM   Complaint  c
    JOIN   Room       r ON r.room_id   = c.room_id
    WHERE  r.hostel_id = p_hostel_id
      AND  c.comp_status NOT IN ('Resolved','Closed');
    RETURN v_count;
END;
$$;

-- F3: Get student's current room info as JSON
CREATE OR REPLACE FUNCTION fn_student_room_info(p_student_id CHAR(13))
RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE v_result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'student_id',    s.student_id,
        'student_name',  s.full_name,
        'hostel',        h.hostel_name,
        'room',          r.room_number,
        'floor',         r.floor_no,
        'alloc_date',    a.allocation_date
    ) INTO v_result
    FROM   Allocation a
    JOIN   Student    s ON s.student_id = a.student_id
    JOIN   Room       r ON r.room_id    = a.room_id
    JOIN   Hostel     h ON h.hostel_id  = r.hostel_id
    WHERE  a.student_id  = p_student_id
      AND  a.alloc_status = 'Active';

    IF NOT FOUND THEN
        RETURN jsonb_build_object('error', 'No active allocation found');
    END IF;
    RETURN v_result;
END;
$$;

-- F4: Allocation priority rank of a student (for reporting)
CREATE OR REPLACE FUNCTION fn_allocation_rank(p_gender CHAR(1))
RETURNS TABLE (
    rank          BIGINT,
    student_id    CHAR(13),
    full_name     VARCHAR(80),
    mother_name   VARCHAR(80),
    cgpa          NUMERIC(4,2),
    is_allocated  BOOLEAN
) LANGUAGE sql AS $$
    SELECT
        ROW_NUMBER() OVER (ORDER BY s.mother_name ASC, s.cgpa DESC) AS rank,
        s.student_id,
        s.full_name,
        s.mother_name,
        s.cgpa,
        EXISTS (
            SELECT 1 FROM Allocation a
            WHERE a.student_id   = s.student_id
              AND a.alloc_status = 'Active'
        ) AS is_allocated
    FROM Student s
    WHERE s.gender = p_gender;
$$;


-- ══════════════════════════════════════════════════════════════
--  SECTION 4 – STANDALONE CURSOR DEMO  (for project report)
--  Shown as a DO block so professor can run and see output
-- ══════════════════════════════════════════════════════════════

-- CUR1: Print allocation priority list for Male students
DO $$
DECLARE
    cur_priority CURSOR FOR
        SELECT student_id, full_name, mother_name, cgpa
        FROM   Student
        WHERE  gender = 'M'
        ORDER  BY mother_name ASC, cgpa DESC;
    v_rec  RECORD;
    v_rank INT := 1;
BEGIN
    RAISE NOTICE '--- Male Allocation Priority List ---';
    OPEN cur_priority;
    LOOP
        FETCH cur_priority INTO v_rec;
        EXIT WHEN NOT FOUND;
        RAISE NOTICE 'Rank %-  %-20s  Mother: %-20s  CGPA: %',
            v_rank, v_rec.full_name, v_rec.mother_name, v_rec.cgpa;
        v_rank := v_rank + 1;
    END LOOP;
    CLOSE cur_priority;
END;
$$;

-- ══════════════════════════════════════════════════════════════
--  SECTION 5 – SAMPLE TRANSACTIONS  (for project report)
-- ══════════════════════════════════════════════════════════════

-- TX1: Run full male allocation (wrapped in explicit transaction)
-- BEGIN;
--   CALL sp_bulk_allocate_rooms('M');
-- COMMIT;

-- TX2: Run full female allocation
-- BEGIN;
--   CALL sp_bulk_allocate_rooms('F');
-- COMMIT;

-- TX3: Transfer + SAVEPOINT demo
-- BEGIN;
--   SAVEPOINT before_transfer;
--   CALL sp_transfer_student('1024031113', 5);   -- change room_id as needed
--   -- If something goes wrong: ROLLBACK TO SAVEPOINT before_transfer;
-- COMMIT;

-- ══════════════════════════════════════════════════════════════
--  END OF procedures.sql
-- ══════════════════════════════════════════════════════════════
