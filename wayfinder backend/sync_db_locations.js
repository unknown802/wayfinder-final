const { Pool } = require('pg');
const fs = require('fs');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'wayfinder_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'aswin',
});

// Load the exported JSON from the frontend's campusData.js
let landmarks = [];
try {
  landmarks = JSON.parse(fs.readFileSync('./landmarks.json', 'utf8'));
} catch (e) {
  console.error("Could not read landmarks.json. Run node -e \"...\" to export it first.");
  process.exit(1);
}

async function syncLocations() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Get existing locations
    const res = await client.query('SELECT id, name FROM locations');
    const existingLocations = res.rows;

    let updated = 0;
    let created = 0;

    for (const lm of landmarks) {
      if (!lm.position) continue;

      const [x, y] = lm.position;
      
      // Try to find a match by exact name
      let dbLoc = existingLocations.find(l => l.name.toLowerCase() === lm.name.toLowerCase());
      
      // Handle known renames/mismatches
      if (!dbLoc) {
        if (lm.name === 'Main Drinking Water Tank' || lm.name === 'Space for KG Design' || lm.name === 'Rain Water Harvesting Tank' || lm.name === 'Vehicle Shed') {
          // Skip these or insert them
        }
      }

      if (dbLoc) {
        // Update
        await client.query(
          'UPDATE locations SET x_coordinate = $1, y_coordinate = $2 WHERE id = $3',
          [x, y, dbLoc.id]
        );
        updated++;
      } else {
        // Create new location
        // We need building_id and category_id. We'll leave them null or pick first available if not strictly required
        // Schema: name, floor_number (default 0), is_visible (default true), x_coordinate, y_coordinate
        const insertRes = await client.query(
          'INSERT INTO locations (name, floor_number, is_visible, x_coordinate, y_coordinate) VALUES ($1, $2, $3, $4, $5) RETURNING id',
          [lm.name, 0, true, x, y]
        );
        created++;
      }
    }

    await client.query('COMMIT');
    console.log(`✅ Synchronization Complete. Updated: ${updated}, Created: ${created}`);

    // Fetch all locations to dump a mapping for the frontend
    const finalRes = await client.query('SELECT id, name, x_coordinate, y_coordinate FROM locations WHERE x_coordinate IS NOT NULL');
    fs.writeFileSync('./db_locations.json', JSON.stringify(finalRes.rows, null, 2));
    console.log("Exported db_locations.json");
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error during sync:', err);
  } finally {
    client.release();
    pool.end();
  }
}

syncLocations();
