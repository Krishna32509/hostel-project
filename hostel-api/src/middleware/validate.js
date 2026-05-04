const { body, param, validationResult } = require('express-validator');

const handle = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};

const rules = {
  login: [
    body('id').notEmpty().trim().withMessage('ID is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    body('role').isIn(['admin','student','staff']).withMessage('Invalid role.'),
  ],
  student: [
    body('student_id').notEmpty().trim().isLength({ min:5, max:13 }).withMessage('Invalid student ID.'),
    body('full_name').notEmpty().trim().isLength({ max:80 }).withMessage('Name required.'),
    body('father_name').notEmpty().trim().withMessage('Father name required.'),
    body('mother_name').notEmpty().trim().withMessage('Mother name required.'),
    body('gender').isIn(['M','F']).withMessage('Gender must be M or F.'),
    body('dept_code').isIn(['CSE','ECE','ME','CE','CHE','EE','BIO','MCA']).withMessage('Invalid department.'),
    body('study_year').isInt({ min:1, max:5 }).withMessage('Study year must be 1-5.'),
    body('cgpa').isFloat({ min:0, max:10 }).withMessage('CGPA must be between 0 and 10.'),
    body('contact_no').notEmpty().trim().isLength({ min:10, max:15 }).withMessage('Invalid contact number.'),
    body('email').isEmail().normalizeEmail().withMessage('Invalid email.'),
    body('dob').isDate().withMessage('Invalid date of birth.'),
  ],
  complaint: [
    body('student_id').notEmpty().trim().withMessage('Student ID required.'),
    body('complaint_type').isIn(['Electrical','Plumbing','Carpentry','Cleanliness','Network','Other']).withMessage('Invalid complaint type.'),
    body('description').notEmpty().trim().isLength({ min:10, max:500 }).withMessage('Description must be 10-500 characters.'),
  ],
  allocation: [
    body('student_id').notEmpty().trim().withMessage('Student ID required.'),
    body('room_id').isInt({ min:1 }).withMessage('Valid room ID required.'),
  ],
  transfer: [
    body('student_id').notEmpty().trim().withMessage('Student ID required.'),
    body('new_room_id').isInt({ min:1 }).withMessage('Valid room ID required.'),
  ],
  setPassword: [
    body('student_id').notEmpty().trim().withMessage('Student ID required.'),
    body('current_password').notEmpty().withMessage('Current password required.'),
    body('new_password').isLength({ min:8 }).withMessage('New password must be at least 8 characters.')
      .matches(/[A-Z]/).withMessage('Must contain an uppercase letter.')
      .matches(/[0-9]/).withMessage('Must contain a number.'),
  ],
};

module.exports = { rules, handle };
