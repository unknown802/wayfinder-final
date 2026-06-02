const { pool } = require('./db');

async function fix() {
  // Find nearest connected node for each disconnected node
  // and generate INSERT statements for the missing edges

  const disconnectedNodes = [
    { id: '084da07f-acd3-4887-b841-bf3cb6375b82', name: 'E_BoysHostel',         x: 374, y: 421 },
    { id: 'f8b124ee-c768-47a9-a12c-c15a6f85706d', name: 'E_KGISLParking',        x: 371, y: 473 },
    { id: '9e0d0e7a-225a-4e3c-ae5b-7fc080382003', name: 'E_ITTower2Parking',     x: 420, y: 1160 },
    { id: 'dbe63665-5f96-499f-88f3-a74cbc069c68', name: 'N_M_Hostel',            x: 434, y: 439 },
    { id: '6c780210-1b5d-4900-8e8d-072bc5b7f02a', name: 'N_W_Dining',            x: 411, y: 908 },
  ];

  // Get all connected nodes
  const allNodes = await pool.query('SELECT id, name, x_coordinate AS x, y_coordinate AS y FROM navigation_nodes');

  const connectedNodeIds = new Set(allNodes.rows.map(n => n.id));
  disconnectedNodes.forEach(n => connectedNodeIds.delete(n.id));

  const connectedRows = allNodes.rows.filter(n => connectedNodeIds.has(n.id));

  console.log('-- SQL to connect isolated nodes to nearest connected neighbor');
  console.log('-- Run these in your PostgreSQL database:\n');

  for (const isolatedNode of disconnectedNodes) {
    // Find nearest connected node
    let nearest = null;
    let nearestDist = Infinity;

    connectedRows.forEach(n => {
      const dx = n.x - isolatedNode.x;
      const dy = n.y - isolatedNode.y;
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d < nearestDist) { nearestDist = d; nearest = n; }
    });

    const dist = Math.round(nearestDist);
    console.log(`-- ${isolatedNode.name} --> ${nearest.name} (distance: ${dist}px)`);
    console.log(`INSERT INTO navigation_edges (id, from_node, to_node, distance)`);
    console.log(`VALUES (gen_random_uuid(), '${isolatedNode.id}', '${nearest.id}', ${dist});`);
    console.log(`-- Reverse direction`);
    console.log(`INSERT INTO navigation_edges (id, from_node, to_node, distance)`);
    console.log(`VALUES (gen_random_uuid(), '${nearest.id}', '${isolatedNode.id}', ${dist});`);
    console.log('');
  }

  pool.end();
}

fix().catch(console.error);
