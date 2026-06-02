const { pool } = require('./db');

async function insertMissingLocations() {
  // These are the frontend landmarks that don't exist in the DB.
  // We'll insert them as locations and map them to the nearest existing navigation node.
  // Format: { name, node_name_to_map }
  const missing = [
    // Exact name fixes for near-matches
    // (these overlap with existing - skip, handled in campusData.js fix)

    // New locations to add
    { name: 'STP Area',                      node: 'N_W_Hostel' },
    { name: 'Parking Shed',                  node: 'N_M_Top' },
    { name: 'Ladies Hostel',                 node: 'N_M_Gate' },
    { name: 'EB Room',                       node: 'N_EP_Facilities' },
    { name: 'Admin Block',                   node: 'N_M_KGISL' },
    { name: 'Rain Water Harvesting Tank',    node: 'N_EP_Garden' },
    { name: 'FSL',                           node: 'N_EP_Garden' },
    { name: 'Boys Hostel NMH',               node: 'E_BoysHostel' },
    { name: 'Kite Academic Block',           node: 'E_KiteAcademicBlock' },
    { name: 'Kite Gym',                      node: 'E_KiteGym' },
    { name: 'Kite Lab',                      node: 'E_KiteAcademicBlock' },
    { name: 'Parking Area',                  node: 'N_W_Parking' },
    { name: 'Gate 1',                        node: 'N_M_MainGateBarrier' },
    { name: 'Volleyball Court',              node: 'E_KiteGym' },
    { name: 'Garden',                        node: 'N_EP_Garden' },
    { name: 'Power House',                   node: 'N_EP_Garden' },
    { name: 'Gate 4',                        node: 'N_West_Pedestrian_Gate' },
    { name: 'Gate 3',                        node: 'N_EP_Facilities' },
    { name: 'Gate 5',                        node: 'N_M_MainGateBarrier' },
    { name: 'Gate 2',                        node: 'N_M_MainGateBarrier' },
    { name: 'KG College Of Arts And Science', node: 'E_KGISL' },
    { name: 'IT Parking',                    node: 'N_M_IT' },
    { name: 'IT Tower GSS',                  node: 'E_ITTower' },
    { name: 'Gas Room',                      node: 'N_EP_Garden' },
  ];

  for (const item of missing) {
    // Check if already exists
    const existing = await pool.query('SELECT id FROM locations WHERE LOWER(name) = LOWER($1)', [item.name]);
    if (existing.rowCount > 0) {
      console.log(`⚠️  Already exists: ${item.name}`);
      continue;
    }

    // Find node
    const nodeRes = await pool.query('SELECT id FROM navigation_nodes WHERE name = $1', [item.node]);
    if (nodeRes.rowCount === 0) {
      console.log(`❌ Node not found: ${item.node} for ${item.name}`);
      continue;
    }

    const nodeId = nodeRes.rows[0].id;

    // Insert location
    const locRes = await pool.query(
      `INSERT INTO locations (id, name, is_visible, floor_number) 
       VALUES (gen_random_uuid(), $1, true, 0)
       RETURNING id`,
      [item.name]
    );
    const locId = locRes.rows[0].id;

    // Insert location_nodes mapping
    await pool.query(
      `INSERT INTO location_nodes (location_id, node_id) VALUES ($1, $2)`,
      [locId, nodeId]
    );

    console.log(`✅ Added: ${item.name} → ${item.node}`);
  }

  console.log('\nDone!');
  pool.end();
}

insertMissingLocations().catch(console.error);
