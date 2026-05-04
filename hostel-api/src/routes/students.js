const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly, selfOrAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { rules, handle } = require('../middleware/validate');
const router = express.Router();
router.get('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { dept, gender, year, unallocated } = req.query;
  let sql = `SELECT s.student_id, s.full_name, s.mother_name, s.gender, s.study_year, s.cgpa, s.contact_no, s.email, d.dept_name, CASE WHEN a.student_id IS NOT NULL THEN true ELSE false END AS is_allocated, h.hostel_name, r.room_number FROM Student s JOIN Department d ON d.dept_code = s.dept_code LEFT JOIN Allocation a ON a.student_id = s.student_id AND a.alloc_status = 'Active' LEFT JOIN Room r ON r.room_id = a.room_id LEFT JOIN Hostel h ON h.hostel_id = r.hostel_id WHERE 1=1`;
  const params = [];
  if (dept)   { params.push(dept);           sql += ` AND s.dept_code = $${params.length}`; }
  if (gender) { params.push(gender);         sql += ` AND s.gender = $${params.length}`; }
  if (year)   { params.push(parseInt(year)); sql += ` AND s.study_year = $${params.length}`; }
  if (unallocated === 'true') sql += ` AND a.student_id IS NULL`;
  sql += ` ORDER BY s.mother_name ASC, s.cgpa DESC`;
  const result = await query(sql, params);
  res.json({ success: true, count: result.rows.length, data: result.rows });
}));
router.get('/:studentId', authenticate, selfOrAdmin, asyncHandler(async (req, res) => {
  const result = await query(`SELECT s.*, d.dept_name FROM Student s JOIN Department d ON d.dept_code = s.dept_code WHERE s.student_id = $1`, [req.params.studentId]);
  if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, data: result.rows[0] });
}));
router.get('/:studentId/room', authenticate, selfOrAdmin, asyncHandler(async (req, res) => {
  const result = await query(`SELECT fn_student_room_info($1) AS info`, [req.params.studentId]);
  res.json({ success: true, data: result.rows[0].info });
}));
router.get('/:studentId/complaints', authenticate, selfOrAdmin, asyncHandler(async (req, res) => {
  const result = await query(`SELECT c.complaint_id, c.complaint_type, c.description, c.date_reported, c.comp_status, c.resolution_date, st.full_name AS assigned_staff, r.room_number, h.hostel_name FROM Complaint c JOIN Room r ON r.room_id = c.room_id JOIN Hostel h ON h.hostel_id = r.hostel_id LEFT JOIN Staff st ON st.staff_id = c.assigned_staff_id WHERE c.student_id = $1 ORDER BY c.date_reported DESC`, [req.params.studentId]);
  res.json({ success: true, data: result.rows });
}));
router.post('/', authenticate, adminOnly, rules.student, handle, asyncHandler(async (req, res) => {
  const { student_id, full_name, father_name, mother_name, gender, dept_code, study_year, cgpa, contact_no, email, dob, address } = req.body;
  const result = await query(`INSERT INTO Student (student_id, full_name, father_name, mother_name, gender, dept_code, study_year, cgpa, contact_no, email, dob, address) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`, [student_id, full_name, father_name, mother_name, gender, dept_code, study_year, cgpa, contact_no, email, dob, address]);
  res.status(201).json({ success: true, data: result.rows[0] });
}));
router.put('/:studentId', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { full_name, contact_no, email, study_year, cgpa, address } = req.body;
  const result = await query(`UPDATE Student SET full_name=COALESCE($1,full_name), contact_no=COALESCE($2,contact_no), email=COALESCE($3,email), study_year=COALESCE($4,study_year), cgpa=COALESCE($5,cgpa), address=COALESCE($6,address) WHERE student_id=$7 RETURNING *`, [full_name, contact_no, email, study_year, cgpa, address, req.params.studentId]);
  if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, data: result.rows[0] });
}));
module.exports = router;
