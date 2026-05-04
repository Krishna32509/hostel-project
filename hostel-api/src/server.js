require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes       = require('./routes/auth');
const dashboardRoutes  = require('./routes/dashboard');
const studentRoutes    = require('./routes/students');
const hostelRoutes     = require('./routes/hostels');
const roomRoutes       = require('./routes/rooms');
const allocationRoutes = require('./routes/allocations');
const complaintRoutes  = require('./routes/complaints');
const staffRoutes      = require('./routes/staff');

const { errorHandler } = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 4000;

// Security headers
app.use(helmet());

// CORS
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));

app.use(express.json());

// Strict rate limit on login — 5 attempts per 15 min per IP
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
}));

// General rate limit — 100 requests per 15 min per IP
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests. Slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
}));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth',        authRoutes);
app.use('/api/dashboard',   dashboardRoutes);
app.use('/api/students',    studentRoutes);
app.use('/api/hostels',     hostelRoutes);
app.use('/api/rooms',       roomRoutes);
app.use('/api/allocations', allocationRoutes);
app.use('/api/complaints',  complaintRoutes);
app.use('/api/staff',       staffRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// Global error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀  Hostel Management API running on http://localhost:${PORT}`);
  console.log(`🔒  Helmet security headers enabled`);
  console.log(`⏱   Rate limiting enabled`);
});

module.exports = app;
