-- ============================================================
--  queries.sql  –  SQL Queries & Demonstrations
--  Run AFTER schema.sql, seed.sql, procedures.sql
-- ============================================================
SET search_path = hostel;

-- ══════════════════════════════════════════════════════════════
--  STEP 1: RUN ALLOCATIONS  (execute once after seeding)
-- ══════════════════════════════════════════════════════════════
CALL sp_bulk_allocate_rooms('M');
CALL sp_bulk_allocate_rooms('F');


-- ══════════════════════════════════════════════════════════════
--  SECTION A: BASIC RETRIEVAL QUERIES
-- ══════════════════════════════════════════════════════════════

-- Q1: View all current active allocations
SELECT * FROM vw_current_allocations ORDER BY hostel_name, room_number;

-- Q2: Room availability summary per hostel
SELECT * FROM vw_room_availability ORDER BY hostel_name;

-- Q3: All students with their allocation status
SELECT
    s.student_id,
    s.full_name,
    s.gender,
    d.dept_name,
    s.cgpa,
    COALESCE(h.hostel_name || ' / ' || r.room_number, 'NOT ALLOCATED') AS accommodation
FROM Student s
JOIN Department d ON d.dept_code = s.dept_code
LEFT JOIN Allocation a ON a.student_id = s.student_id AND a.alloc_status = 'Active'
LEFT JOIN Room r   ON r.room_id    = a.room_id
LEFT JOIN Hostel h ON h.hostel_id  = r.hostel_id
ORDER BY s.mother_name ASC, s.cgpa DESC;

-- Q4: Students NOT yet allocated a room
SELECT student_id, full_name, gender, cgpa, mother_name
FROM vw_unallocated_students;


-- ══════════════════════════════════════════════════════════════
--  SECTION B: JOIN QUERIES
-- ══════════════════════════════════════════════════════════════

-- Q5: Full hostel roster (multi-table join)
SELECT
    h.hostel_name,
    r.room_number,
    r.floor_no,
    s.student_id,
    s.full_name,
    d.dept_name,
    s.study_year,
    s.cgpa,
    a.allocation_date
FROM Allocation a
JOIN Student    s ON s.student_id = a.student_id
JOIN Room       r ON r.room_id    = a.room_id
JOIN Hostel     h ON h.hostel_id  = r.hostel_id
JOIN Department d ON d.dept_code  = s.dept_code
WHERE a.alloc_status = 'Active'
ORDER BY h.hostel_name, r.floor_no, r.room_number;

-- Q6: Complaints with assigned staff and resolution time
SELECT
    c.complaint_id,
    s.full_name         AS student,
    h.hostel_name,
    r.room_number,
    c.complaint_type,
    c.comp_status,
    st.full_name        AS assigned_staff,
    ROUND(
      EXTRACT(EPOCH FROM (COALESCE(c.resolution_date, now()) - c.date_reported)) / 3600
    , 1)                AS hours_elapsed
FROM Complaint c
JOIN Student s  ON s.student_id  = c.student_id
JOIN Room    r  ON r.room_id     = c.room_id
JOIN Hostel  h  ON h.hostel_id   = r.hostel_id
LEFT JOIN Staff st ON st.staff_id = c.assigned_staff_id
ORDER BY c.date_reported DESC;


-- ══════════════════════════════════════════════════════════════
--  SECTION C: SUBQUERIES
-- ══════════════════════════════════════════════════════════════

-- Q7: Rooms that have NEVER had a complaint
SELECT r.room_id, h.hostel_name, r.room_number, r.occupancy, r.capacity
FROM Room r
JOIN Hostel h ON h.hostel_id = r.hostel_id
WHERE r.room_id NOT IN (SELECT DISTINCT room_id FROM Complaint)
ORDER BY h.hostel_name, r.room_number;

-- Q8: Students with CGPA above the average CGPA of their hostel block
SELECT
    s.full_name,
    h.hostel_name,
    s.cgpa,
    ROUND(block_avg.avg_cgpa, 2) AS block_avg_cgpa
FROM Allocation a
JOIN Student s ON s.student_id = a.student_id
JOIN Room    r ON r.room_id    = a.room_id
JOIN Hostel  h ON h.hostel_id  = r.hostel_id
JOIN (
    SELECT r2.hostel_id, AVG(s2.cgpa) AS avg_cgpa
    FROM   Allocation a2
    JOIN   Student s2 ON s2.student_id = a2.student_id
    JOIN   Room    r2 ON r2.room_id    = a2.room_id
    WHERE  a2.alloc_status = 'Active'
    GROUP  BY r2.hostel_id
) block_avg ON block_avg.hostel_id = r.hostel_id
WHERE a.alloc_status = 'Active'
  AND s.cgpa > block_avg.avg_cgpa
ORDER BY h.hostel_name, s.cgpa DESC;

-- Q9: Students who have filed more than 1 complaint
SELECT
    s.student_id,
    s.full_name,
    COUNT(c.complaint_id) AS complaint_count
FROM Student s
JOIN Complaint c ON c.student_id = s.student_id
GROUP BY s.student_id, s.full_name
HAVING COUNT(c.complaint_id) > 1
ORDER BY complaint_count DESC;


-- ══════════════════════════════════════════════════════════════
--  SECTION D: AGGREGATE QUERIES
-- ══════════════════════════════════════════════════════════════

-- Q10: Occupancy stats per hostel
SELECT
    h.hostel_name,
    h.hostel_type,
    COUNT(r.room_id)                 AS total_rooms,
    SUM(r.capacity)                  AS total_beds,
    SUM(r.occupancy)                 AS occupied_beds,
    SUM(r.capacity - r.occupancy)    AS free_beds,
    ROUND(100.0 * SUM(r.occupancy) / NULLIF(SUM(r.capacity), 0), 1) AS occupancy_pct
FROM Hostel h
LEFT JOIN Room r ON r.hostel_id = h.hostel_id
GROUP BY h.hostel_id, h.hostel_name, h.hostel_type
ORDER BY occupancy_pct DESC;

-- Q11: Complaints grouped by type and status
SELECT
    complaint_type,
    comp_status,
    COUNT(*)            AS count,
    ROUND(AVG(
        EXTRACT(EPOCH FROM (COALESCE(resolution_date, now()) - date_reported)) / 3600
    ), 1)               AS avg_hours_to_resolve
FROM Complaint
GROUP BY complaint_type, comp_status
ORDER BY complaint_type, comp_status;

-- Q12: Department-wise CGPA distribution in hostels
SELECT
    h.hostel_name,
    d.dept_name,
    COUNT(s.student_id) AS students,
    ROUND(AVG(s.cgpa), 2) AS avg_cgpa,
    MAX(s.cgpa)           AS max_cgpa,
    MIN(s.cgpa)           AS min_cgpa
FROM Allocation a
JOIN Student    s  ON s.student_id = a.student_id
JOIN Department d  ON d.dept_code  = s.dept_code
JOIN Room       r  ON r.room_id    = a.room_id
JOIN Hostel     h  ON h.hostel_id  = r.hostel_id
WHERE a.alloc_status = 'Active'
GROUP BY h.hostel_name, d.dept_name
ORDER BY h.hostel_name, avg_cgpa DESC;

-- Q13: Monthly complaint trend (GROUP BY month)
SELECT
    DATE_TRUNC('month', date_reported) AS month,
    COUNT(*)                            AS total_complaints,
    COUNT(*) FILTER (WHERE comp_status IN ('Resolved','Closed')) AS resolved,
    COUNT(*) FILTER (WHERE comp_status NOT IN ('Resolved','Closed')) AS pending
FROM Complaint
GROUP BY month
ORDER BY month;


-- ══════════════════════════════════════════════════════════════
--  SECTION E: FUNCTION CALLS
-- ══════════════════════════════════════════════════════════════

-- E1: Available beds in A Block (hostel_id = 1)
SELECT fn_available_beds(1) AS available_beds_A_Block;

-- E2: Open complaints in KC Bhawan (hostel_id = 4)
SELECT fn_open_complaints(4) AS open_complaints_KC;

-- E3: Room info for a specific student
SELECT fn_student_room_info('1024031113') AS room_info;

-- E4: Full male allocation priority ranking
SELECT * FROM fn_allocation_rank('M') ORDER BY rank;

-- E5: Full female allocation priority ranking
SELECT * FROM fn_allocation_rank('F') ORDER BY rank;


-- ══════════════════════════════════════════════════════════════
--  SECTION F: PROCEDURE DEMOS
-- ══════════════════════════════════════════════════════════════

-- F1: Register a complaint (student must be allocated first)
CALL sp_register_complaint(
    '1024031113',
    'Electrical',
    'Tube light in room is not working since 2 days.'
);

CALL sp_register_complaint(
    '1024031201',
    'Plumbing',
    'Tap in washroom is leaking constantly.'
);

CALL sp_register_complaint(
    '1024032001',
    'Network',
    'WiFi connectivity is extremely slow on floor 1.'
);

-- F2: Assign staff to complaint
CALL sp_assign_staff_to_complaint(1, 1);   -- complaint_id=1, staff_id=1

-- F3: View complaint dashboard after above
SELECT * FROM vw_complaint_dashboard ORDER BY date_reported DESC;

-- F4: Transfer a student to another room
-- CALL sp_transfer_student('1024031113', 5);

-- F5: Vacate a student
-- CALL sp_vacate_student('1024031113');


-- ══════════════════════════════════════════════════════════════
--  SECTION G: AUDIT LOG QUERIES
-- ══════════════════════════════════════════════════════════════

-- G1: All recent changes across tables
SELECT log_id, table_name, operation, record_id, changed_by, changed_at
FROM   Audit_Log
ORDER  BY changed_at DESC
LIMIT  20;

-- G2: All changes to a specific student's allocation
SELECT *
FROM   Audit_Log
WHERE  table_name = 'allocation'
  AND  record_id  = (
      SELECT allocation_id::TEXT FROM Allocation
      WHERE student_id = '1024031113'
      LIMIT 1
  );


-- ══════════════════════════════════════════════════════════════
--  SECTION H: VIEWS DEMO
-- ══════════════════════════════════════════════════════════════

-- H1: Materialized view snapshot
SELECT * FROM mvw_hostel_stats ORDER BY hostel_name;

-- H2: Room availability view
SELECT * FROM vw_room_availability;

-- H3: Current allocations for CSE department only
SELECT * FROM vw_current_allocations
WHERE dept_name = 'Computer Science & Engineering'
ORDER BY hostel_name, room_number;

-- ══════════════════════════════════════════════════════════════
--  END OF queries.sql
-- ══════════════════════════════════════════════════════════════
