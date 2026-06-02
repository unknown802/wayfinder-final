require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'wayfinder_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

const runMigrations = async () => {
  try {
    console.log('Running migrations...');
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS landmarks (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          building_id UUID REFERENCES buildings(id) ON DELETE SET NULL,
          category VARCHAR(100),
          status VARCHAR(20) DEFAULT 'active',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ landmarks table created');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS navigation_routes (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          from_location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
          to_location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
          route_type VARCHAR(50) DEFAULT 'general',
          status VARCHAR(20) DEFAULT 'active',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ navigation_routes table created');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS qr_codes (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
          qr_data TEXT,
          category VARCHAR(100),
          status VARCHAR(20) DEFAULT 'active',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ qr_codes table created');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS qr_scans (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          qr_code_id UUID REFERENCES qr_codes(id) ON DELETE CASCADE,
          scanned_at TIMESTAMP DEFAULT NOW(),
          device_type VARCHAR(50),
          user_agent TEXT
      );
    `);
    console.log('✅ qr_scans table created');

    console.log('Migrations completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await pool.end();
  }
};

runMigrations();
