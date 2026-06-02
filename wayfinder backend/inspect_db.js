const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: 'localhost', port: 5432,
  database: 'wayfinder_db', user: 'postgres', password: 'aswin'
});

async function run() {
  // Check actual position and x_coordinate, y_coordinate values
  const result = await pool.query(
    'SELECT id, name, x_coordinate, y_coordinate, position FROM locations ORDER BY name'
  );
  console.log('=== LOCATIONS WITH COORDINATE VALUES ===');
  result.rows.forEach(r => {
    console.log(JSON.stringify({
      name: r.name,
      x_coordinate: r.x_coordinate,
      y_coordinate: r.y_coordinate,
      position: r.position
    }));
  });

  await pool.end();
}

run().catch(e => { console.error(e.message); process.exit(1); });
