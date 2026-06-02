require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'wayfinder_db',
  user: 'postgres',
  password: process.env.DB_PASSWORD
});
pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
  .then(res => console.log(res.rows.map(r => r.table_name)))
  .catch(console.error)
  .finally(() => pool.end());
