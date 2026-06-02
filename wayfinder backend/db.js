// ============================================================
// db.js — PostgreSQL Connection Pool
//
// This file creates and exports a reusable PostgreSQL connection
// pool using the 'pg' (node-postgres) library.
//
// Why a pool? Creating a new database connection for every request
// is expensive. A pool maintains a set of ready connections and
// reuses them across requests, greatly improving performance.
// ============================================================

const { Pool } = require('pg');
require('dotenv').config();

// ----------------------------------------------------------
// Build the pool configuration from environment variables.
// All sensitive values (host, password, etc.) are stored in
// the .env file and never hard-coded here.
// ----------------------------------------------------------
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'wayfinder_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,

  // Maximum number of simultaneous connections in the pool
  max: parseInt(process.env.DB_POOL_MAX, 10) || 10,

  // How long (ms) a client is allowed to remain idle before
  // it is closed and removed from the pool
  idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT, 10) || 30000,

  // How long (ms) to wait when acquiring a connection from
  // the pool before throwing an error
  connectionTimeoutMillis: parseInt(process.env.DB_POOL_CONNECTION_TIMEOUT, 10) || 2000,
});

// ----------------------------------------------------------
// Listen for unexpected errors on idle clients.
// Without this handler, the error would be uncaught and could
// crash the Node.js process.
// ----------------------------------------------------------
pool.on('error', (err) => {
  console.error('❌  Unexpected error on idle PostgreSQL client:', err.message);
  process.exit(-1);
});

// ----------------------------------------------------------
// connectDB — verifies the pool can reach the database.
// Call this once at server startup to fail fast if credentials
// or network access are misconfigured.
// ----------------------------------------------------------
const connectDB = async () => {
  let client;
  try {
    client = await pool.connect();
    console.log('✅  PostgreSQL connected successfully');
    console.log(`    Host     : ${process.env.DB_HOST || 'localhost'}`);
    console.log(`    Database : ${process.env.DB_NAME || 'wayfinder_db'}`);
  } catch (err) {
    console.error('❌  Failed to connect to PostgreSQL:', err.message);
    process.exit(1); // Exit immediately — the server cannot run without DB access
  } finally {
    // Always release the client back to the pool, even if an error occurred
    if (client) client.release();
  }
};

module.exports = { pool, connectDB };
