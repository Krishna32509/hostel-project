const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();
router.get('/summary', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const [students, rooms, allocations, complaints] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM Student`),
    query(`SELECT COUNT(*) AS total_rooms, SUM(capacity) AS total_beds, SUM(occupancy) AS occupied_beds, SUM(capacity-occupancy) AS free_beds, COUNT(*) FILTER (WHERE room_status='Available') AS available_rooms, COUNT(*) FILTER (WHERE room_status='Full') AS full_rooms FROM Room`),
    query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE alloc_status='Active') AS active, COUNT(*) FILTER (WHERE alloc_status='Vacated') AS vacated FROM Allocation`),
    query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE comp_status='Pending') AS pending, COUNT(*) FILTER (WHERE comp_status='Assigned') AS assigned, COUNT(*) FILTER (WHERE comp_status='In Progress') AS in_progress, COUNT(*) FILTER (WHERE comp_status='Resolved') AS resolved, COUNT(*) FILTER (WHERE comp_status='Closed') AS closed FROM Complaint`),
  ]);
  res.json({ success: true, data: { students: students.rows[0], rooms: rooms.rows[0], allocations: allocations.rows[0], complaints: complaints.rows[0] } });
}));
router.get('/hostel-stats', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const result = await query(`SELECT * FROM vw_room_availability ORDER BY hostel_name`);
  res.json({ success: true, data: result.rows });
}));
router.get('/complaint-trend', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const result = await query(`SELECT TO_CHAR(DATE_TRUNC('month', date_reported), 'Mon YYYY') AS month, COUNT(*) AS total, COUNT(*) FILTER (WHERE comp_status IN ('Resolved','Closed')) AS resolved, COUNT(*) FILTER (WHERE comp_status NOT IN ('Resolved','Closed')) AS pending FROM Complaint GROUP BY DATE_TRUNC('month', date_reported) ORDER BY DATE_TRUNC('month', date_reported)`);
  res.json({ success: true, data: result.rows });
}));
router.get('/allocation-rank', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const gender = req.query.gender || 'M';
  const result = await query(`SELECT * FROM fn_allocation_rank($1) ORDER BY rank`, [gender]);
  res.json({ success: true, data: result.rows });
}));
module.exports = router;
