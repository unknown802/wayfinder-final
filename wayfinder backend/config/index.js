// ============================================================
// config/index.js — Centralised Application Configuration
//
// All environment-derived constants are read once here and
// exported as a plain object.  The rest of the application
// imports from this file instead of accessing process.env
// directly, which makes it easy to add validation, defaults,
// or transformations in one place.
// ============================================================

require('dotenv').config();

const config = {
  // ── Server ──────────────────────────────────────────────
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // ── Database ─────────────────────────────────────────────
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    name: process.env.DB_NAME || 'wayfinder_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  },

  // ── CORS ─────────────────────────────────────────────────
  // In production, restrict this to your actual front-end URL.
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

module.exports = config;
