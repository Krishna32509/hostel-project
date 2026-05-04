require('dotenv').config();
const express  = require('express');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcryptjs');
const { query } = require('../db');
const { asyncHandler } = require('../middleware/errorHandler');
const { rules, handle } = require('../middleware/validate');
const router = express.Router();

router.post('/login', rules.login, handle, asyncHandler(async (req, res) => {
  const { id, password, role } = req.body;
  let payload;

  if (role === 'admin') {
    const adminId       = process.env.ADMIN_ID || 'admin';
    const adminPassHash = process.env.ADMIN_PASS_HASH;
    if (!adminPassHash) {
      if (id !== adminId || password !== 'admin123')
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    } else {
      if (id !== adminId || !(await bcrypt.compare(password, adminPassHash)))
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    payload = { role: 'admin', name: 'Hostel Administrator' };

  } else if (role === 'student') {
    const result = await query(
      `SELECT student_id, full_name, contact_no, gender, password_hash
       FROM Student WHERE TRIM(student_id) = $1`, [id.trim()]
    );
    if (result.rows.length === 0)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    const student = result.rows[0];
    let valid = false;
    if (student.password_hash) {
      valid = await bcrypt.compare(password, student.password_hash);
    } else {
      valid = password === student.contact_no.trim().slice(-4);
    }
    if (!valid)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    payload = { role:'student', student_id:student.student_id.trim(), name:student.full_name, gender:student.gender };

  } else if (role === 'staff') {
    const result = await query(
      `SELECT staff_id, full_name, role FROM Staff WHERE staff_id = $1`, [parseInt(id)]
    );
    if (result.rows.length === 0)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    if (password !== `staff${id}`)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    payload = { role:'staff', staff_id:result.rows[0].staff_id, name:result.rows[0].full_name, staff_role:result.rows[0].role };
  }

  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
  res.json({ success: true, token, user: payload });
}));

router.post('/set-password', rules.setPassword, handle, asyncHandler(async (req, res) => {
  const { student_id, current_password, new_password } = req.body;
  const result = await query(
    `SELECT student_id, contact_no, password_hash FROM Student WHERE TRIM(student_id) = $1`,
    [student_id.trim()]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Student not found.' });
  const student = result.rows[0];
  let valid = student.password_hash
    ? await bcrypt.compare(current_password, student.password_hash)
    : current_password === student.contact_no.trim().slice(-4);
  if (!valid)
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
  const hash = await bcrypt.hash(new_password, 12);
  await query(`UPDATE Student SET password_hash = $1 WHERE TRIM(student_id) = $2`, [hash, student_id.trim()]);
  res.json({ success: true, message: 'Password updated successfully.' });
}));

module.exports = router;
