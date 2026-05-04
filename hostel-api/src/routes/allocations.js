const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

router.get('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const result = await query(`SELECT * FROM vw_current_allocations ORDER BY hostel_name, room_number`);
  res.json({ success: true, count: result.rows.length, data: result.rows });
}));

router.post('/bulk', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { gender } = req.body;
  if (!['M','F'].includes(gender))
    return res.status(400).json({ success: false, message: 'gender must be M or F' });
  await query(`CALL sp_bulk_allocate_rooms($1)`, [gender]);
  const stats = await query(`SELECT * FROM vw_room_availability ORDER BY hostel_name`);
  res.json({ success: true, message: `Bulk allocation completed for gender: ${gender}`, data: stats.rows });
}));

router.post('/manual', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { student_id, room_id } = req.body;
  const result = await query(
    `INSERT INTO Allocation (student_id, room_id, alloc_status) VALUES ($1, $2, 'Active') RETURNING *`,
    [student_id?.trim(), room_id]
  );
  res.status(201).json({ success: true, data: result.rows[0] });
}));

router.put('/transfer', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { student_id, new_room_id } = req.body;
  if (!student_id || !new_room_id)
    return res.status(400).json({ success: false, message: 'student_id and new_room_id are required.' });
  try {
    await query(`CALL sp_transfer_student($1, $2)`, [student_id.trim(), parseInt(new_room_id)]);
    res.json({ success: true, message: `Student ${student_id.trim()} transferred to room ${new_room_id}.` });
  } catch(e) {
    res.status(400).json({ success: false, message: e.message });
  }
}));

router.put('/vacate', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { student_id } = req.body;
  if (!student_id)
    return res.status(400).json({ success: false, message: 'student_id is required.' });
  try {
    await query(`CALL sp_vacate_student($1)`, [student_id.trim()]);
    res.json({ success: true, message: `Student ${student_id.trim()} vacated successfully.` });
  } catch(e) {
    res.status(400).json({ success: false, message: e.message });
  }
}));

router.get('/history/:studentId', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT a.allocation_id, a.room_id, r.room_number, h.hostel_name,
            a.allocation_date, a.vacate_date, a.alloc_status
     FROM Allocation a
     JOIN Room r ON r.room_id = a.room_id
     JOIN Hostel h ON h.hostel_id = r.hostel_id
     WHERE a.student_id = $1 ORDER BY a.allocation_date DESC`,
    [req.params.studentId.trim()]
  );
  res.json({ success: true, data: result.rows });
}));

module.exports = router;
