const { pool } = require('./db');
pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'location_nodes'`)
  .then(r => console.log("location_nodes schema:", JSON.stringify(r.rows)))
  .catch(console.error)
  .finally(() => pool.end());
