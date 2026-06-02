const { pool } = require('./db');

async function applyFix() {
  const fixes = [
    // E_BoysHostel -> N_W_Hostel (64px)
    { from: '084da07f-acd3-4887-b841-bf3cb6375b82', to: 'a8fdec81-946b-455f-870c-830a766153c1', dist: 64 },
    // E_KGISLParking -> E_KiteAcademicBlock (58px)
    { from: 'f8b124ee-c768-47a9-a12c-c15a6f85706d', to: '7dd3a4a7-f88c-4c21-9ab4-9cbdedf0a97d', dist: 58 },
    // E_ITTower2Parking -> ped (205px)
    { from: '9e0d0e7a-225a-4e3c-ae5b-7fc080382003', to: 'c132c0ac-8c1b-4ee3-a605-a7559f9e3223', dist: 205 },
    // N_M_Hostel -> N_BoysHostel_North_Entry (50px)
    { from: 'dbe63665-5f96-499f-88f3-a74cbc069c68', to: 'e4ad4b71-d6ed-43a0-b8f6-e7968e3a5001', dist: 50 },
    // N_W_Dining -> E_DiningHall (7px)
    { from: '6c780210-1b5d-4900-8e8d-072bc5b7f02a', to: 'e399a7ab-faff-4667-b7ee-9b4e6b0f157b', dist: 7 },
  ];

  for (const fix of fixes) {
    // Forward
    await pool.query(
      'INSERT INTO navigation_edges (id, from_node, to_node, distance) VALUES (gen_random_uuid(), $1, $2, $3)',
      [fix.from, fix.to, fix.dist]
    );
    // Reverse
    await pool.query(
      'INSERT INTO navigation_edges (id, from_node, to_node, distance) VALUES (gen_random_uuid(), $1, $2, $3)',
      [fix.to, fix.from, fix.dist]
    );
    console.log(`✅ Connected: ${fix.from} <-> ${fix.to} (${fix.dist}px)`);
  }

  console.log('\n✅ All 5 disconnected nodes are now connected!');
  pool.end();
}

applyFix().catch(console.error);
