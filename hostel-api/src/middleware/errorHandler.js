const PG_ERROR_MAP = {
  P0001: { status: 409, message: 'Room is already at full capacity.' },
  P0002: { status: 409, message: 'Student already has an active room allocation.' },
  P0003: { status: 422, message: 'Gender mismatch.' },
  P0004: { status: 404, message: 'No active allocation found.' },
  P0005: { status: 422, message: 'Student has no active allocation.' },
  P0006: { status: 404, message: 'Staff member not found.' },
  P0007: { status: 409, message: 'Staff member is currently unavailable.' },
  '23505': { status: 409, message: 'Duplicate entry.' },
  '23503': { status: 422, message: 'Referenced record does not exist.' },
  '23514': { status: 422, message: 'Data failed validation check.' },
};
const errorHandler = (err, req, res, next) => {
  console.error('ERROR:', err.message);
  const pgError = PG_ERROR_MAP[err.code];
  if (pgError) return res.status(pgError.status).json({ success: false, message: pgError.message });
  return res.status(err.statusCode || 500).json({ success: false, message: err.message || 'Internal server error.' });
};
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { errorHandler, asyncHandler };
