const { pool } = require('./db');
const aStarService = require('./services/aStarService');

async function audit() {
  await aStarService.reloadGraph();
  const cache = aStarService.getGraphCache();
  const { nodes, adjacencyList } = cache;

  // Find disconnected nodes (0 edges)
  const disconnected = Object.entries(adjacencyList)
    .filter(([_, neighbors]) => neighbors.length === 0)
    .map(([id]) => ({ id, name: nodes[id].name, x: nodes[id].x, y: nodes[id].y }));

  console.log('\n=== DISCONNECTED NODES (0 edges) ===');
  console.log(JSON.stringify(disconnected, null, 2));

  // BFS to find all connected components
  const allIds = Object.keys(nodes);
  const visited = new Set();
  const components = [];

  allIds.forEach(id => {
    if (!visited.has(id)) {
      const comp = [];
      const queue = [id];
      visited.add(id);
      while (queue.length) {
        const curr = queue.shift();
        comp.push(nodes[curr].name);
        (adjacencyList[curr] || []).forEach(n => {
          if (!visited.has(n.to_id)) { visited.add(n.to_id); queue.push(n.to_id); }
        });
      }
      components.push(comp);
    }
  });

  console.log('\n=== CONNECTED COMPONENTS ===');
  components.forEach((c, i) => {
    console.log(`Component ${i+1} (${c.length} nodes): ${c.join(', ')}`);
  });

  // Find all location-node mappings and check reachability to E_KGISL
  const locRes = await pool.query(`
    SELECT l.name AS location, n.name AS node_name, ln.node_id
    FROM locations l
    JOIN location_nodes ln ON l.id = ln.location_id
    JOIN navigation_nodes n ON n.id = ln.node_id
    ORDER BY l.name
  `);

  const pivot = '698d1ff0-845e-436a-b33b-faf5e4db5cd6'; // E_KGISL node id
  console.log('\n=== LOCATION → NODE REACHABILITY FROM E_KGISL ===');
  locRes.rows.forEach(row => {
    if (row.node_id === pivot) { console.log(`✅ ${row.location} → ${row.node_name} (SOURCE)`); return; }
    const result = aStarService.aStar(pivot, row.node_id);
    const status = result ? `✅ Reachable (dist: ${result.distance})` : `❌ UNREACHABLE`;
    console.log(`${status} | ${row.location} → ${row.node_name}`);
  });

  pool.end();
}

audit().catch(console.error);
