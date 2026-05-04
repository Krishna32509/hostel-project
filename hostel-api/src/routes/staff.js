const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

router.get('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { available, role, hostel_id } = req.query;
  let sql = `SELECT s.staff_id, s.full_name, s.role, s.contact_no, s.is_available,
           h.hostel_name, COUNT(c.complaint_id) AS active_complaints
    FROM Staff s
    LEFT JOIN Hostel h ON h.hostel_id = s.hostel_id
    LEFT JOIN Complaint c ON c.assigned_staff_id = s.staff_id
                          AND c.comp_status NOT IN ('Resolved','Closed')
    WHERE 1=1`;
  const params = [];
  if (available !== undefined) { params.push(available === 'true'); sql += ` AND s.is_available = $${params.length}`; }
  if (role)      { params.push(role);      sql += ` AND s.role = $${params.length}`; }
  if (hostel_id) { params.push(hostel_id); sql += ` AND s.hostel_id = $${params.length}`; }
  sql += ` GROUP BY s.staff_id, h.hostel_name ORDER BY s.role, s.full_name`;
  const result = await query(sql, params);
  res.json({ success: true, data: result.rows });
}));

// GET /api/staff/:staffId/complaints  – complaints assigned to this staff member
router.get('/:staffId/complaints', authenticate, asyncHandler(async (req, res) => {
  const { staffId } = req.params;
  // Staff can only see their own, admin can see any
  if (req.user.role === 'staff' && req.user.staff_id !== parseInt(staffId)) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  const result = await query(`
    SELECT c.complaint_id, c.complaint_type, c.description,
           c.date_reported, c.comp_status, c.resolution_date,
           s.full_name AS student_name, s.student_id,
           r.room_number, r.floor_no, h.hostel_name,
           EXTRACT(EPOCH FROM (COALESCE(c.resolution_date, now()) - c.date_reported))/3600 AS hours_elapsed
    FROM Complaint c
    JOIN Student s ON s.student_id = c.student_id
    JOIN Room r ON r.room_id = c.room_id
    JOIN Hostel h ON h.hostel_id = r.hostel_id
    WHERE c.assigned_staff_id = $1
    ORDER BY c.date_reported DESC
  `, [staffId]);
  res.json({ success: true, data: result.rows });
}));

// PUT /api/staff/:staffId/complaints/:complaintId/status  – staff marks in progress
router.put('/:staffId/complaints/:complaintId/status', authenticate, asyncHandler(async (req, res) => {
  const { comp_status } = req.body;
  const allowed = ['In Progress', 'Resolved', 'Closed'];
  if (!allowed.includes(comp_status))
    return res.status(400).json({ success: false, message: `Status must be one of: ${allowed.join(', ')}` });

  const result = await query(
    `UPDATE Complaint SET comp_status = $1 WHERE complaint_id = $2 AND assigned_staff_id = $3 RETURNING *`,
    [comp_status, req.params.complaintId, req.params.staffId]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Complaint not found or not assigned to you.' });
  res.json({ success: true, data: result.rows[0] });
}));

router.put('/:staffId/availability', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { is_available } = req.body;
  const result = await query(
    `UPDATE Staff SET is_available = $1 WHERE staff_id = $2 RETURNING *`,
    [is_available, req.params.staffId]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Staff not found.' });
  res.json({ success: true, data: result.rows[0] });
}));

module.exports = router;
