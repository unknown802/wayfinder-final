const { pool } = require('../db');
const aStarService = require('../services/aStarService');
const { generateInstructions } = require('../services/navigationInstructionService');

// ── Location coordinate cache (for instruction landmark detection) ───────────
let locationCoordsCache = null;

async function getLocationCoords() {
  if (locationCoordsCache) return locationCoordsCache;
  const res = await pool.query(`
    SELECT l.name, n.x_coordinate AS x, n.y_coordinate AS y
    FROM locations l
    JOIN location_nodes ln ON l.id = ln.location_id
    JOIN navigation_nodes n ON ln.node_id = n.id
  `);
  locationCoordsCache = res.rows;
  return locationCoordsCache;
}

// Clear location cache when graph reloads
function clearLocationCache() { locationCoordsCache = null; }

// GET /api/navigation/graph
// Returns all nodes and edges for the navigation graph
const getNavigationGraph = async (req, res, next) => {
  try {
    // ── Fetch all nodes ──────────────────────────────────────────────────
    const nodesResult = await pool.query(`
      SELECT
        id,
        name,
        x_coordinate AS x,
        y_coordinate AS y
      FROM navigation_nodes
      ORDER BY name
    `);

    // ── Fetch all edges (with both endpoints' coordinates) ───────────────
    const edgesResult = await pool.query(`
      SELECT
        e.id,
        e.from_node   AS from_id,
        e.to_node     AS to_id,
        e.distance,
        fn.name       AS from_name,
        fn.x_coordinate AS from_x,
        fn.y_coordinate AS from_y,
        tn.name       AS to_name,
        tn.x_coordinate AS to_x,
        tn.y_coordinate AS to_y
      FROM navigation_edges e
      JOIN navigation_nodes fn ON fn.id = e.from_node
      JOIN navigation_nodes tn ON tn.id = e.to_node
      ORDER BY fn.name, tn.name
    `);

    // ── Build validation report ──────────────────────────────────────────
    const nodes    = nodesResult.rows;
    const edges    = edgesResult.rows;
    const nodeIds  = new Set(nodes.map(n => n.id));

    const isolatedNodes = nodes.filter(n =>
      !edges.some(e => e.from_id === n.id || e.to_id === n.id)
    );

    const missingCoords = nodes.filter(n =>
      n.x === null || n.y === null
    );

    const brokenEdges = edges.filter(e =>
      !nodeIds.has(e.from_id) || !nodeIds.has(e.to_id)
    );

    return res.status(200).json({
      success: true,
      nodes,
      edges,
      stats: {
        total_nodes:    nodes.length,
        total_edges:    edges.length,
      },
      validation: {
        isolated_nodes:   isolatedNodes.map(n => ({ id: n.id, name: n.name })),
        missing_coords:   missingCoords.map(n => ({ id: n.id, name: n.name })),
        broken_edges:     brokenEdges.map(e => ({
          id: e.id, from_id: e.from_id, to_id: e.to_id
        })),
      },
    });
  } catch (err) {
    console.error('[Graph API] Error:', err.message);
    next(err);
  }
};

// POST /api/navigation/nodes
const addNode = async (req, res, next) => {
  try {
    const { name, x, y } = req.body;
    const result = await pool.query(`
      INSERT INTO navigation_nodes (id, name, x_coordinate, y_coordinate, position)
      VALUES (gen_random_uuid(), $1, $2, $3, ST_SetSRID(ST_MakePoint($4::float, $5::float), 0))
      RETURNING id, name, x_coordinate AS x, y_coordinate AS y
    `, [name, x, y, x, y]);
    
    // Auto-reload graph cache
    aStarService.reloadGraph();
    
    res.status(201).json({ success: true, node: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /api/navigation/nodes/:id
const updateNode = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { x, y } = req.body;
    const result = await pool.query(`
      UPDATE navigation_nodes
      SET x_coordinate = $1, y_coordinate = $2, position = ST_SetSRID(ST_MakePoint($4::float, $5::float), 0)
      WHERE id = $3
      RETURNING id, name, x_coordinate AS x, y_coordinate AS y
    `, [x, y, id, x, y]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Node not found' });
    
    // Auto-reload graph cache
    aStarService.reloadGraph();
    
    res.status(200).json({ success: true, node: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/navigation/nodes/:id
const deleteNode = async (req, res, next) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM navigation_edges WHERE from_node = $1 OR to_node = $1', [id]);
    const result = await pool.query('DELETE FROM navigation_nodes WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Node not found' });
    
    // Auto-reload graph cache
    aStarService.reloadGraph();
    
    res.status(200).json({ success: true, message: 'Node deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/navigation/edges
const addEdge = async (req, res, next) => {
  try {
    const { from_id, to_id } = req.body;
    const result = await pool.query(`
      INSERT INTO navigation_edges (id, from_node, to_node, distance)
      SELECT
        gen_random_uuid(), $1, $2,
        ST_Distance(
          (SELECT position FROM navigation_nodes WHERE id = $1),
          (SELECT position FROM navigation_nodes WHERE id = $2)
        )
      RETURNING id, from_node AS from_id, to_node AS to_id, distance
    `, [from_id, to_id]);
    
    // Auto-reload graph cache
    aStarService.reloadGraph();
    
    res.status(201).json({ success: true, edge: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/navigation/edges/:id
const deleteEdge = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM navigation_edges WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Edge not found' });
    
    // Auto-reload graph cache
    aStarService.reloadGraph();
    
    res.status(200).json({ success: true, message: 'Edge deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/navigation/reload-graph
const reloadGraphEndpoint = async (req, res, next) => {
  try {
    const success = await aStarService.reloadGraph();
    clearLocationCache(); // also bust the location coordinate cache
    if (success) {
      res.status(200).json({ success: true, message: 'Graph reloaded successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to reload graph' });
    }
  } catch (err) {
    next(err);
  }
};

// GET /api/navigation/route?source=...&destination=...
const getRoute = async (req, res, next) => {
  try {
    const { source, destination } = req.query;

    if (!source || !destination) {
      return res.status(400).json({ success: false, message: 'Source and destination are required' });
    }

    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Source and destination cannot be the same' });
    }

    // Resolve location names to node IDs (case-insensitive and whitespace-tolerant)
    const resolveQuery = `
      SELECT l.name, ln.node_id 
      FROM locations l
      LEFT JOIN location_nodes ln ON l.id = ln.location_id
      WHERE TRIM(LOWER(l.name)) IN (TRIM(LOWER($1)), TRIM(LOWER($2)))
    `;
    const resolveRes = await pool.query(resolveQuery, [source, destination]);

    let sourceNodeId = null;
    let destNodeId = null;
    let sourceExists = false;
    let destExists = false;

    resolveRes.rows.forEach(row => {
      if (row.name.trim().toLowerCase() === source.trim().toLowerCase()) {
        sourceExists = true;
        if (row.node_id) sourceNodeId = row.node_id;
      }
      if (row.name.trim().toLowerCase() === destination.trim().toLowerCase()) {
        destExists = true;
        if (row.node_id) destNodeId = row.node_id;
      }
    });

    if (!sourceExists) {
      return res.status(404).json({ success: false, message: `Source location '${source}' not found in database.` });
    }
    if (!destExists) {
      return res.status(404).json({ success: false, message: `Destination location '${destination}' not found in database.` });
    }
    if (!sourceNodeId) {
      return res.status(404).json({ success: false, message: `Source location '${source}' is not mapped to a graph node.` });
    }
    if (!destNodeId) {
      return res.status(404).json({ success: false, message: `Destination location '${destination}' is not mapped to a graph node.` });
    }

    console.log(`[Routing API] Resolved '${source}' -> ${sourceNodeId}, '${destination}' -> ${destNodeId}`);
    
    const routeResult = aStarService.aStar(sourceNodeId, destNodeId);

    if (!routeResult) {
      // Check if it's a disconnected graph issue
      const diagnostics = aStarService.getDiagnostics();
      if (diagnostics.connectedComponents > 1) {
        return res.status(404).json({ success: false, message: 'No route exists between selected landmarks (Graph contains disconnected components).' });
      }
      return res.status(404).json({ success: false, message: 'No route exists between selected landmarks.' });
    }

    // ── TASK 1: Path consistency audit before instruction generation ────────
    console.log('[Route API] ── Path → Instruction Consistency Audit ──');
    console.log(`[Route API] A* path nodes  : ${routeResult.path.length}`);
    console.log(`[Route API] Path[0]        : id=${routeResult.path[0]?.id} name="${routeResult.path[0]?.name}"`);
    console.log(`[Route API] Path[last]     : id=${routeResult.path[routeResult.path.length-1]?.id} name="${routeResult.path[routeResult.path.length-1]?.name}"`);
    console.log('[Route API] Passing exact A* path to generateInstructions — no alternate routing.');

    // ── Generate human-friendly navigation instructions ──────────────────
    const locationCoords = await getLocationCoords();
    const { instructions, landmarksUsed, debug } = generateInstructions(
      routeResult.path, source, destination, locationCoords
    );

    // ── TASK 1: Verify instruction path matches route path ───────────────
    const instructionNodes = debug.instructionSourceNodes
      .filter(i => i.generatedFromNodeA)
      .map(i => i.generatedFromNodeA.id);
    const routeNodeIds = new Set(routeResult.path.map(n => n.id));
    const orphanNodes  = instructionNodes.filter(id => !routeNodeIds.has(id));
    if (orphanNodes.length > 0) {
      console.error('[Route API] ⚠ CONSISTENCY VIOLATION: Instructions reference nodes not in A* path:', orphanNodes);
    } else {
      console.log('[Route API] ✓ All instruction nodes confirmed on A* path.');
    }

    const response = {
      success: true,
      source,
      destination,
      distance:  routeResult.distance,
      nodeCount: routeResult.nodeCount,
      edgeCount: routeResult.edgeCount,
      turnCount: routeResult.turnCount,
      path:      routeResult.path,
      instructions,
      landmarksUsed,
      // TASK 2: Always include a summary debug block
      instructionDebug: {
        routeNodeCount:       routeResult.path.length,
        simplifiedNodeCount:  debug.simplifiedNodes.length,
        turnEventsDetected:   debug.turnEventsDetected,
        instructionCount:     instructions.length,
        consistencyCheck:     orphanNodes.length === 0 ? 'PASS' : `FAIL (${orphanNodes.length} orphan nodes)`,
        // Full detail only with ?debug=true
        ...(req.query.debug === 'true' ? {
          routeNodes:             debug.routeNodes,
          simplifiedNodes:        debug.simplifiedNodes,
          instructionSourceNodes: debug.instructionSourceNodes,
        } : {}),
      }
    };

    res.status(200).json(response);

  } catch (err) {
    next(err);
  }
};

// GET /api/navigation/route/debug
const getRouteDebug = (req, res, next) => {
  try {
    const diagnostics = aStarService.getDiagnostics();
    res.status(200).json({
      success: true,
      data: diagnostics
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/navigation/route/validate
const validateRoute = async (req, res, next) => {
  try {
    const { source, destination } = req.body;
    
    if (!source || !destination) {
      return res.status(400).json({ success: false, message: 'Source and destination required in body' });
    }

    const resolveQuery = `
      SELECT l.name, ln.node_id 
      FROM locations l
      LEFT JOIN location_nodes ln ON l.id = ln.location_id
      WHERE TRIM(LOWER(l.name)) IN (TRIM(LOWER($1)), TRIM(LOWER($2)))
    `;
    const resolveRes = await pool.query(resolveQuery, [source, destination]);

    let sourceNode = null;
    let destinationNode = null;
    let sourceExists = false;
    let destinationExists = false;

    resolveRes.rows.forEach(row => {
      if (row.name.trim().toLowerCase() === source.trim().toLowerCase()) {
        sourceExists = true;
        if (row.node_id) sourceNode = row.node_id;
      }
      if (row.name.trim().toLowerCase() === destination.trim().toLowerCase()) {
        destinationExists = true;
        if (row.node_id) destinationNode = row.node_id;
      }
    });

    let isReachable = false;
    let shortestDistance = null;

    if (sourceNode && destinationNode) {
      const routeResult = aStarService.aStar(sourceNode, destinationNode);
      if (routeResult) {
        isReachable = true;
        shortestDistance = routeResult.distance;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        sourceExists,
        destinationExists,
        sourceNode,
        destinationNode,
        isReachable,
        shortestDistance
      }
    });

  } catch (err) {
    next(err);
  }
};

module.exports = { 
  getNavigationGraph,
  addNode,
  updateNode,
  deleteNode,
  addEdge,
  deleteEdge,
  reloadGraphEndpoint,
  getRoute,
  getRouteDebug,
  validateRoute
};
