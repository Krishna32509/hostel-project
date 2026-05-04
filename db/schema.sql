-- ============================================================
--  HOSTEL ROOM ALLOCATION & COMPLAINT MANAGEMENT SYSTEM
--  Thapar Institute of Engineering and Technology
--  UCS310 – Database Management Systems
--  Authors: Gautam Bandil, Bhavkaran Raj Singh, Krishna Suneja
-- ============================================================
--  File     : schema.sql
--  Purpose  : DDL – Create all tables, constraints, indexes,
--             views, audit log, and helper sequences.
--  DBMS     : PostgreSQL 15+
-- ============================================================

-- ──────────────────────────────────────────────
--  0.  SETUP – drop & recreate schema cleanly
-- ──────────────────────────────────────────────
DROP SCHEMA IF EXISTS hostel CASCADE;
CREATE SCHEMA hostel;
SET search_path = hostel;

-- ──────────────────────────────────────────────
--  1.  DEPARTMENT  (lookup table)
--      Eliminates transitive dependency:
--      Dept_Code → Dept_Name  (kept separate → BCNF)
-- ──────────────────────────────────────────────
CREATE TABLE Department (
    dept_code   CHAR(5)      PRIMARY KEY,          -- e.g. 'CSE', 'ECE'
    dept_name   VARCHAR(80)  NOT NULL UNIQUE
);

-- ──────────────────────────────────────────────
--  2.  HOSTEL  (one row per hostel block)
-- ──────────────────────────────────────────────
CREATE TABLE Hostel (
    hostel_id      SERIAL       PRIMARY KEY,
    hostel_name    VARCHAR(60)  NOT NULL UNIQUE,   -- e.g. 'A Block', 'Kalpana Chawla Bhawan'
    hostel_type    CHAR(1)      NOT NULL           -- 'M' = Male  |  'F' = Female
                   CHECK (hostel_type IN ('M','F')),
    total_capacity INT          NOT NULL CHECK (total_capacity > 0),
    warden_name    VARCHAR(80),
    contact_no     VARCHAR(15)
);

-- ──────────────────────────────────────────────
--  3.  ROOM  (belongs to one hostel)
-- ──────────────────────────────────────────────
CREATE TABLE Room (
    room_id      SERIAL      PRIMARY KEY,
    hostel_id    INT         NOT NULL
                 REFERENCES Hostel(hostel_id) ON DELETE RESTRICT,
    room_number  VARCHAR(10) NOT NULL,             -- e.g. 'A-101'
    floor_no     SMALLINT    NOT NULL CHECK (floor_no >= 0),
    capacity     SMALLINT    NOT NULL CHECK (capacity BETWEEN 1 AND 4),
    occupancy    SMALLINT    NOT NULL DEFAULT 0
                 CHECK (occupancy >= 0),
    room_status  VARCHAR(20) NOT NULL DEFAULT 'Available'
                 CHECK (room_status IN ('Available','Full','Under Maintenance')),

    -- occupancy must never exceed capacity (enforced by trigger too)
    CONSTRAINT chk_occupancy_limit CHECK (occupancy <= capacity),
    -- room_number unique within the same hostel
    UNIQUE (hostel_id, room_number)
);

-- ──────────────────────────────────────────────
--  4.  STUDENT
--      BCNF note: dept_code is a FK → Department
--      so Dept_Name never repeats here (no transitive dep.)
-- ──────────────────────────────────────────────
CREATE TABLE Student (
    student_id   CHAR(13)     PRIMARY KEY,         -- e.g. '1024031113'
    full_name    VARCHAR(80)  NOT NULL,
    father_name  VARCHAR(80)  NOT NULL,
    mother_name  VARCHAR(80)  NOT NULL,             -- allocation priority key
    gender       CHAR(1)      NOT NULL CHECK (gender IN ('M','F')),
    dept_code    CHAR(5)      NOT NULL
                 REFERENCES Department(dept_code),
    study_year   SMALLINT     NOT NULL CHECK (study_year BETWEEN 1 AND 5),
    cgpa         NUMERIC(4,2) NOT NULL              -- tiebreaker
                 CHECK (cgpa BETWEEN 0.00 AND 10.00),
    contact_no   VARCHAR(15)  NOT NULL,
    email        VARCHAR(100) NOT NULL UNIQUE,
    dob          DATE         NOT NULL,
    address      TEXT,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ──────────────────────────────────────────────
--  5.  STAFF  (maintenance / hostel supervisors)
-- ──────────────────────────────────────────────
CREATE TABLE Staff (
    staff_id     SERIAL      PRIMARY KEY,
    full_name    VARCHAR(80) NOT NULL,
    role         VARCHAR(40) NOT NULL              -- 'Warden','Plumber','Electrician', etc.
                 CHECK (role IN ('Warden','Electrician','Plumber',
                                 'Carpenter','Cleaner','Network','Other')),
    hostel_id    INT
                 REFERENCES Hostel(hostel_id) ON DELETE SET NULL,
    contact_no   VARCHAR(15) NOT NULL,
    is_available BOOLEAN     NOT NULL DEFAULT TRUE
);

-- ──────────────────────────────────────────────
--  6.  ALLOCATION
--      One active allocation per student at a time
--      (enforced by partial unique index below)
-- ──────────────────────────────────────────────
CREATE TABLE Allocation (
    allocation_id   SERIAL      PRIMARY KEY,
    student_id      CHAR(13)    NOT NULL
                    REFERENCES Student(student_id) ON DELETE RESTRICT,
    room_id         INT         NOT NULL
                    REFERENCES Room(room_id)       ON DELETE RESTRICT,
    allocation_date DATE        NOT NULL DEFAULT CURRENT_DATE,
    vacate_date     DATE,                           -- NULL = currently residing
    alloc_status    VARCHAR(10) NOT NULL DEFAULT 'Active'
                    CHECK (alloc_status IN ('Active','Vacated','Transferred')),

    -- A student can only have ONE active allocation at a time
    CONSTRAINT chk_vacate_after_alloc
        CHECK (vacate_date IS NULL OR vacate_date >= allocation_date)
);

-- Only one Active allocation per student at a time
CREATE UNIQUE INDEX idx_one_active_alloc
    ON Allocation(student_id)
    WHERE alloc_status = 'Active';

-- ──────────────────────────────────────────────
--  7.  COMPLAINT
-- ──────────────────────────────────────────────
CREATE TABLE Complaint (
    complaint_id      SERIAL       PRIMARY KEY,
    student_id        CHAR(13)     NOT NULL
                      REFERENCES Student(student_id) ON DELETE CASCADE,
    room_id           INT          NOT NULL
                      REFERENCES Room(room_id)       ON DELETE RESTRICT,
    complaint_type    VARCHAR(20)  NOT NULL
                      CHECK (complaint_type IN ('Electrical','Plumbing','Carpentry',
                                                'Cleanliness','Network','Other')),
    description       TEXT         NOT NULL,
    date_reported     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    comp_status       VARCHAR(15)  NOT NULL DEFAULT 'Pending'
                      CHECK (comp_status IN ('Pending','Assigned','In Progress',
                                             'Resolved','Closed')),
    assigned_staff_id INT
                      REFERENCES Staff(staff_id) ON DELETE SET NULL,
    resolution_date   TIMESTAMPTZ,
    resolution_notes  TEXT,

    CONSTRAINT chk_resolution_after_report
        CHECK (resolution_date IS NULL OR resolution_date >= date_reported)
);

-- ──────────────────────────────────────────────
--  8.  AUDIT LOG  (tracks every DML change)
-- ──────────────────────────────────────────────
CREATE TABLE Audit_Log (
    log_id       BIGSERIAL    PRIMARY KEY,
    table_name   VARCHAR(40)  NOT NULL,
    operation    CHAR(6)      NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    record_id    TEXT         NOT NULL,             -- PK value of changed row (as text)
    old_data     JSONB,                             -- NULL for INSERT
    new_data     JSONB,                             -- NULL for DELETE
    changed_by   VARCHAR(60)  NOT NULL DEFAULT current_user,
    changed_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ══════════════════════════════════════════════
--  INDEXES  (query optimisation)
-- ══════════════════════════════════════════════

-- Student lookup by mother_name (allocation ordering)
CREATE INDEX idx_student_mother_name ON Student(mother_name ASC);
-- Student lookup by CGPA (tiebreaker – DESC so higher CGPA gets priority)
CREATE INDEX idx_student_cgpa        ON Student(cgpa DESC);
-- Room availability lookup
CREATE INDEX idx_room_status         ON Room(room_status, hostel_id);
-- Complaint queries by status
CREATE INDEX idx_complaint_status    ON Complaint(comp_status, date_reported);
-- Allocation history per student
CREATE INDEX idx_alloc_student       ON Allocation(student_id, alloc_status);
-- Audit log lookup by table + time
CREATE INDEX idx_audit_table_time    ON Audit_Log(table_name, changed_at DESC);

-- ══════════════════════════════════════════════
--  VIEWS
-- ══════════════════════════════════════════════

-- V1: Current active allocations (admin dashboard)
CREATE OR REPLACE VIEW vw_current_allocations AS
SELECT
    a.allocation_id,
    s.student_id,
    s.full_name          AS student_name,
    s.gender,
    d.dept_name,
    s.study_year,
    s.cgpa,
    h.hostel_name,
    r.room_number,
    r.floor_no,
    r.capacity,
    r.occupancy,
    a.allocation_date
FROM Allocation a
JOIN Student  s ON s.student_id = a.student_id
JOIN Room     r ON r.room_id    = a.room_id
JOIN Hostel   h ON h.hostel_id  = r.hostel_id
JOIN Department d ON d.dept_code = s.dept_code
WHERE a.alloc_status = 'Active';

-- V2: Room availability summary per hostel
CREATE OR REPLACE VIEW vw_room_availability AS
SELECT
    h.hostel_id,
    h.hostel_name,
    h.hostel_type,
    COUNT(r.room_id)                                    AS total_rooms,
    SUM(r.capacity)                                     AS total_beds,
    SUM(r.occupancy)                                    AS occupied_beds,
    SUM(r.capacity - r.occupancy)                       AS available_beds,
    COUNT(r.room_id) FILTER (WHERE r.room_status = 'Available') AS available_rooms,
    COUNT(r.room_id) FILTER (WHERE r.room_status = 'Full')      AS full_rooms,
    ROUND(
        100.0 * SUM(r.occupancy) / NULLIF(SUM(r.capacity),0), 2
    )                                                   AS occupancy_pct
FROM Hostel h
LEFT JOIN Room r ON r.hostel_id = h.hostel_id
GROUP BY h.hostel_id, h.hostel_name, h.hostel_type;

-- V3: Complaint dashboard
CREATE OR REPLACE VIEW vw_complaint_dashboard AS
SELECT
    c.complaint_id,
    s.student_id,
    s.full_name         AS student_name,
    h.hostel_name,
    r.room_number,
    c.complaint_type,
    c.description,
    c.date_reported,
    c.comp_status,
    st.full_name        AS assigned_to,
    c.resolution_date,
    EXTRACT(EPOCH FROM (COALESCE(c.resolution_date, now()) - c.date_reported))/3600
                        AS hours_elapsed
FROM Complaint c
JOIN Student  s  ON s.student_id  = c.student_id
JOIN Room     r  ON r.room_id     = c.room_id
JOIN Hostel   h  ON h.hostel_id   = r.hostel_id
LEFT JOIN Staff st ON st.staff_id = c.assigned_staff_id;

-- V4: Unallocated students (for allocation procedure input)
CREATE OR REPLACE VIEW vw_unallocated_students AS
SELECT
    s.student_id,
    s.full_name,
    s.mother_name,
    s.cgpa,
    s.gender,
    s.dept_code
FROM Student s
WHERE NOT EXISTS (
    SELECT 1 FROM Allocation a
    WHERE a.student_id = s.student_id
      AND a.alloc_status = 'Active'
)
ORDER BY s.mother_name ASC, s.cgpa DESC;  -- allocation priority order

-- ══════════════════════════════════════════════
--  MATERIALIZED VIEW  (snapshot – refresh daily)
--  Useful for dashboard charts without live query cost
-- ══════════════════════════════════════════════
CREATE MATERIALIZED VIEW mvw_hostel_stats AS
SELECT
    h.hostel_name,
    h.hostel_type,
    COUNT(DISTINCT a.student_id)                        AS current_residents,
    COUNT(DISTINCT c.complaint_id)                      AS total_complaints,
    COUNT(DISTINCT c.complaint_id)
        FILTER (WHERE c.comp_status NOT IN ('Resolved','Closed'))
                                                        AS open_complaints,
    ROUND(AVG(s.cgpa),2)                               AS avg_cgpa
FROM Hostel h
LEFT JOIN Room       r  ON r.hostel_id    = h.hostel_id
LEFT JOIN Allocation a  ON a.room_id      = r.room_id AND a.alloc_status = 'Active'
LEFT JOIN Student    s  ON s.student_id   = a.student_id
LEFT JOIN Complaint  c  ON c.room_id      = r.room_id
GROUP BY h.hostel_name, h.hostel_type
WITH DATA;

-- Refresh command (run in a scheduled job / cron):
-- REFRESH MATERIALIZED VIEW hostel.mvw_hostel_stats;

-- ══════════════════════════════════════════════
--  ROW-LEVEL SECURITY  (RLS)
--  Students can only SELECT their own data
-- ══════════════════════════════════════════════

-- Enable RLS on sensitive tables
ALTER TABLE Student    ENABLE ROW LEVEL SECURITY;
ALTER TABLE Allocation ENABLE ROW LEVEL SECURITY;
ALTER TABLE Complaint  ENABLE ROW LEVEL SECURITY;

-- Admins (role: hostel_admin) bypass all policies
CREATE ROLE hostel_admin;
CREATE ROLE hostel_student;

ALTER TABLE Student    FORCE ROW LEVEL SECURITY;
ALTER TABLE Allocation FORCE ROW LEVEL SECURITY;
ALTER TABLE Complaint  FORCE ROW LEVEL SECURITY;

-- Students can only see their own record
CREATE POLICY student_own_record ON Student
    FOR SELECT TO hostel_student
    USING (student_id = current_setting('app.current_student_id', true));

CREATE POLICY student_own_allocation ON Allocation
    FOR SELECT TO hostel_student
    USING (student_id = current_setting('app.current_student_id', true));

CREATE POLICY student_own_complaint ON Complaint
    FOR SELECT TO hostel_student
    USING (student_id = current_setting('app.current_student_id', true));

-- Admins get full access (bypass RLS)
ALTER TABLE Student    NO FORCE ROW LEVEL SECURITY;   -- re-allow admin bypass
GRANT ALL ON ALL TABLES IN SCHEMA hostel TO hostel_admin;
GRANT SELECT ON Student, Allocation, Complaint TO hostel_student;

-- ══════════════════════════════════════════════
--  END OF schema.sql
-- ══════════════════════════════════════════════
