const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT h.hostel_id, h.hostel_name, h.hostel_type, h.total_capacity,
           h.contact_no,
           s.full_name AS warden_name, s.contact_no AS warden_contact,
           fn_available_beds(h.hostel_id) AS available_beds,
           fn_open_complaints(h.hostel_id) AS open_complaints
    FROM Hostel h
    LEFT JOIN Staff s ON s.staff_id = h.warden_staff_id
    ORDER BY h.hostel_name
  `);
  res.json({ success: true, data: result.rows });
}));

router.get('/:hostelId/availability', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT * FROM vw_room_availability WHERE hostel_id = $1`, [req.params.hostelId]
  );
  if (result.rows.length === 0)
    return res.status(404).json({ success: false, message: 'Hostel not found.' });
  res.json({ success: true, data: result.rows[0] });
}));

router.get('/:hostelId/rooms', authenticate, asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT room_id, room_number, floor_no, capacity, occupancy,
            (capacity-occupancy) AS free_beds, room_status
     FROM Room WHERE hostel_id = $1 ORDER BY floor_no, room_number`,
    [req.params.hostelId]
  );
  res.json({ success: true, data: result.rows });
}));

module.exports = router;
