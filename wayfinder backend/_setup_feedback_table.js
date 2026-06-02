require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'wayfinder_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

const runSetup = async () => {
  try {
    console.log('Setting up navigation_feedback table...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS navigation_feedback (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          source_location VARCHAR(255) NOT NULL,
          destination_location VARCHAR(255) NOT NULL,
          rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
          feedback_text TEXT,
          route_distance NUMERIC NULL,
          route_time_seconds NUMERIC NULL,
          is_reviewed BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log('✅ navigation_feedback table created or already exists');

    // Create indexes for faster analytics queries
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_nav_feedback_rating ON navigation_feedback(rating);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_nav_feedback_created_at ON navigation_feedback(created_at);`);
    console.log('✅ indexes created');

  } catch (err) {
    console.error('Setup failed:', err);
  } finally {
    await pool.end();
  }
};

runSetup();
