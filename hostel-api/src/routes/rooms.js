const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { hostel_id, status, floor } = req.query;
  let sql = `SELECT r.room_id, h.hostel_name, r.room_number, r.floor_no,
           r.capacity, r.occupancy, (r.capacity-r.occupancy) AS free_beds, r.room_status
    FROM Room r JOIN Hostel h ON h.hostel_id = r.hostel_id WHERE 1=1`;
  const params = [];
  if (hostel_id) { params.push(hostel_id); sql += ` AND r.hostel_id = $${params.length}`; }
  if (status)    { params.push(status);    sql += ` AND r.room_status = $${params.length}`; }
  if (floor)     { params.push(floor);     sql += ` AND r.floor_no = $${params.length}`; }
  sql += ` ORDER BY h.hostel_name, r.floor_no, r.room_number`;
  const result = await query(sql, params);
  res.json({ success: true, count: result.rows.length, data: result.rows });
}));

router.get('/:roomId/occupants', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT s.student_id, s.full_name, s.gender, d.dept_name, s.study_year, s.cgpa, a.allocation_date
     FROM Allocation a
     JOIN Student s ON s.student_id = a.student_id
     JOIN Department d ON d.dept_code = s.dept_code
     WHERE a.room_id = $1 AND a.alloc_status = 'Active'`,
    [req.params.roomId]
  );
  res.json({ success: true, data: result.rows });
}));

// Only Under Maintenance can be set manually — Available/Full are system-managed
router.put('/:roomId/status', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { room_status } = req.body;
  if (room_status !== 'Under Maintenance' && room_status !== 'Available')
    return res.status(400).json({ success: false, message: 'Only "Under Maintenance" or "Available" can be set manually.' });

  const result = await query(
    `UPDATE Room SET room_status = $1 WHERE room_id = $2 RETURNING *`,
    [room_status, req.params.roomId]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Room not found.' });
  res.json({ success: true, data: result.rows[0] });
}));

router.post('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { hostel_id, room_number, floor_no, capacity } = req.body;
  const result = await query(
    `INSERT INTO Room (hostel_id, room_number, floor_no, capacity) VALUES ($1,$2,$3,$4) RETURNING *`,
    [hostel_id, room_number, floor_no, capacity]
  );
  res.status(201).json({ success: true, data: result.rows[0] });
}));

module.exports = router;
