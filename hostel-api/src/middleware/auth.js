const jwt = require('jsonwebtoken');
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'No token provided.' });
  const token = authHeader.split(' ')[1];
  try { const decoded = jwt.verify(token, process.env.JWT_SECRET); req.user = decoded; next(); }
  catch (err) { return res.status(401).json({ success: false, message: 'Invalid or expired token.' }); }
};
const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required.' });
  next();
};
const selfOrAdmin = (req, res, next) => {
  const { role, student_id } = req.user || {};
  if (role === 'admin') return next();
  if (role === 'student' && student_id === req.params.studentId) return next();
  return res.status(403).json({ success: false, message: 'Access denied.' });
};
module.exports = { authenticate, adminOnly, selfOrAdmin };
