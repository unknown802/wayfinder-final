require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'wayfinder_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function seedData() {
  try {
    console.log('Seeding initial data...');

    // 1. Insert Categories
    const categories = [
      { name: 'Academic', color: '#1a7a3f' },
      { name: 'Offices', color: '#2b6cb0' },
      { name: 'Dining', color: '#dd6b20' },
      { name: 'Hostel', color: '#805ad5' },
      { name: 'Infrastructure', color: '#718096' },
      { name: 'Medical', color: '#e53e3e' },
      { name: 'Sports', color: '#319795' },
      { name: 'Library', color: '#d69e2e' }
    ];

    const catMap = {};
    for (let i = 0; i < categories.length; i++) {
      const c = categories[i];
      const res = await pool.query(
        'INSERT INTO location_categories (name, color, display_order) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id',
        [c.name, c.color, i + 1]
      );
      if (res.rows.length > 0) {
        catMap[c.name] = res.rows[0].id;
      } else {
        const existing = await pool.query('SELECT id FROM location_categories WHERE name = $1', [c.name]);
        if (existing.rows.length > 0) catMap[c.name] = existing.rows[0].id;
      }
    }
    console.log('✅ Categories seeded');

    // 2. Insert Buildings
    const buildings = [
      'Kite Academic Block',
      'Nursing College',
      'Health Science',
      'KG College Of Arts And Science',
      'Admin Block',
      'IT Tower GSS',
      'Nursing Hostel',
      'Boys Hostel NMH',
      'Ladies Hostel'
    ];

    const bldMap = {};
    for (const b of buildings) {
      const res = await pool.query(
        'INSERT INTO buildings (name, total_floors) VALUES ($1, 4) RETURNING id',
        [b]
      );
      bldMap[b] = res.rows[0].id;
    }
    console.log('✅ Buildings seeded');

    // 3. Insert Locations
    const locations = [
      // Academic
      { name: 'Kite Academic Block Main Entrance', building: 'Kite Academic Block', category: 'Academic', floor: 0 },
      { name: 'Kite Lab', building: 'Kite Academic Block', category: 'Academic', floor: 1 },
      { name: 'Nursing College Classrooms', building: 'Nursing College', category: 'Academic', floor: 1 },
      { name: 'Health Science Labs', building: 'Health Science', category: 'Academic', floor: 2 },
      { name: 'Arts And Science Lecture Hall', building: 'KG College Of Arts And Science', category: 'Academic', floor: 1 },
      
      // Offices
      { name: 'Admin Block Reception', building: 'Admin Block', category: 'Offices', floor: 0 },
      { name: 'KGISL Main Office', building: 'Admin Block', category: 'Offices', floor: 1 },
      { name: 'IT Tower GSS Workspace', building: 'IT Tower GSS', category: 'Offices', floor: 3 },
      
      // Dining
      { name: 'Kite Cafeteria', building: null, category: 'Dining', floor: 0 },
      { name: 'Canteen', building: null, category: 'Dining', floor: 0 },
      { name: 'Kitchen', building: null, category: 'Dining', floor: 0 },
      { name: 'Dining Hall', building: null, category: 'Dining', floor: 0 },
      
      // Hostel
      { name: 'Nursing Hostel Main', building: 'Nursing Hostel', category: 'Hostel', floor: 0 },
      { name: 'Boys Hostel NMH Wing A', building: 'Boys Hostel NMH', category: 'Hostel', floor: 1 },
      { name: 'Ladies Hostel Gate', building: 'Ladies Hostel', category: 'Hostel', floor: 0 },
      
      // Infrastructure
      { name: 'Gate 1', building: null, category: 'Infrastructure', floor: 0 },
      { name: 'Gate 2', building: null, category: 'Infrastructure', floor: 0 }
    ];

    for (const loc of locations) {
      await pool.query(
        'INSERT INTO locations (name, building_id, category_id, floor_number, is_visible) VALUES ($1, $2, $3, $4, true)',
        [loc.name, loc.building ? bldMap[loc.building] : null, catMap[loc.category], loc.floor]
      );
    }
    console.log(`✅ ${locations.length} Locations seeded`);

    console.log('Seeding complete! You can now check the Admin Panel.');

  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await pool.end();
  }
}

seedData();
