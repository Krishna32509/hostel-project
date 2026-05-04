// src/db.js  –  PostgreSQL connection pool
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'hostel_db',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  // keep a few idle connections alive
  max:             10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection on startup
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌  Database connection failed:', err.message);
  } else {
    client.query('SET search_path = hostel', () => {
      release();
      console.log('✅  Connected to PostgreSQL – hostel schema');
    });
  }
});

// Helper: run a query with search_path pre-set
const query = async (text, params) => {
  const client = await pool.connect();
  try {
    await client.query('SET search_path = hostel');
    return await client.query(text, params);
  } finally {
    client.release();
  }
};

module.exports = { pool, query };
