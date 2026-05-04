const express = require('express');
const { query } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { rules, handle } = require('../middleware/validate');
const router = express.Router();

router.get('/stats/summary', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const [byType, byStatus] = await Promise.all([
    query(`SELECT complaint_type, COUNT(*) AS count FROM Complaint GROUP BY complaint_type`),
    query(`SELECT comp_status, COUNT(*) AS count FROM Complaint GROUP BY comp_status`),
  ]);
  res.json({ success: true, data: { by_type: byType.rows, by_status: byStatus.rows } });
}));

router.get('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
  const { status, type } = req.query;
  let sql = `SELECT * FROM vw_complaint_dashboard WHERE 1=1`;
  const params = [];
  if (status) { params.push(status); sql += ` AND comp_status = $${params.length}`; }
  if (type)   { params.push(type);   sql += ` AND complaint_type = $${params.length}`; }
  sql += ` ORDER BY date_reported DESC`;
  const result = await query(sql, params);
  res.json({ success: true, count: result.rows.length, data: result.rows });
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT * FROM vw_complaint_dashboard WHERE complaint_id = $1`, [req.params.id]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  res.json({ success: true, data: result.rows[0] });
}));

router.post('/', authenticate, rules.complaint, handle, asyncHandler(async (req, res) => {
  const { student_id, complaint_type, description } = req.body;
  if (req.user.role === 'student' && req.user.student_id !== student_id) {
    return res.status(403).json({ success: false, message: 'Cannot file complaint for another student.' });
  }
  await query(`CALL sp_register_complaint($1, $2, $3)`, [student_id, complaint_type, description]);
  res.status(201).json({ success: true, message: 'Complaint registered and staff auto-assigned.' });
}));

// Student marks complaint as resolved
router.put('/:id/resolve', authenticate, asyncHandler(async (req, res) => {
  // Get complaint to verify ownership
  const comp = await query(
    `SELECT * FROM Complaint WHERE complaint_id = $1`, [req.params.id]
  );
  if (comp.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Complaint not found.' });

  if (req.user.role === 'student' && comp.rows[0].student_id.trim() !== req.user.student_id) {
    return res.status(403).json({ success: false, message: 'You can only resolve your own complaints.' });
  }

  const result = await query(
    `UPDATE Complaint SET comp_status = 'Resolved', resolution_date = now()
     WHERE complaint_id = $1 RETURNING *`,
    [req.params.id]
  );
  res.json({ success: true, message: 'Complaint marked as resolved. Thank you!', data: result.rows[0] });
}));

router.put('/:id/status', authenticate, asyncHandler(async (req, res) => {
  const { comp_status, resolution_notes } = req.body;
  const allowed = ['Pending','Assigned','In Progress','Resolved','Closed'];
  if (!allowed.includes(comp_status))
    return res.status(400).json({ success: false, message: `Invalid status.` });
  if (!['admin','staff'].includes(req.user.role))
    return res.status(403).json({ success: false, message: 'Only staff or admin can update status.' });
  const result = await query(
    `UPDATE Complaint SET comp_status = $1, resolution_notes = COALESCE($2, resolution_notes)
     WHERE complaint_id = $3 RETURNING *`,
    [comp_status, resolution_notes, req.params.id]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  res.json({ success: true, data: result.rows[0] });
}));

module.exports = router;
