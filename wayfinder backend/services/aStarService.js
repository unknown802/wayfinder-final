const { pool } = require('../db');

// --- Caches ---
let graphCache = {
  nodes: {}, // id -> { id, name, x, y }
  adjacencyList: {} // from_id -> [{ to_id, distance, edge_id }, ...]
};

let routeCache = {}; // "sourceId-destId" -> route_response_object

/**
 * Calculates Euclidean distance between two nodes
 */
function heuristic(nodeA, nodeB) {
  const dx = nodeA.x - nodeB.x;
  const dy = nodeA.y - nodeB.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Reloads the graph from the database into the cache
 */
async function reloadGraph() {
  try {
    console.log('[Routing] Reloading graph cache from database...');
    const nodesRes = await pool.query('SELECT id, name, x_coordinate AS x, y_coordinate AS y FROM navigation_nodes');
    const edgesRes = await pool.query('SELECT id, from_node AS from_id, to_node AS to_id, distance FROM navigation_edges');

    const newNodes = {};
    const newAdjacencyList = {};

    nodesRes.rows.forEach(n => {
      newNodes[n.id] = { id: n.id, name: n.name, x: n.x, y: n.y };
      newAdjacencyList[n.id] = [];
    });

    let edgesAdded = 0;
    edgesRes.rows.forEach(e => {
      if (newAdjacencyList[e.from_id] && newAdjacencyList[e.to_id]) {
        const dist = parseFloat(e.distance);
        
        // Add Forward Edge
        newAdjacencyList[e.from_id].push({
          to_id: e.to_id,
          distance: dist,
          edge_id: e.id
        });
        
        // Add Reverse Edge (Bidirectional Campus Routing)
        newAdjacencyList[e.to_id].push({
          to_id: e.from_id,
          distance: dist,
          edge_id: e.id
        });
        edgesAdded++;
      }
    });

    graphCache = {
      nodes: newNodes,
      adjacencyList: newAdjacencyList
    };

    // Clear route cache whenever graph changes
    routeCache = {};

    console.log(`[Routing] Graph cache ready: ${nodesRes.rowCount} nodes, ${edgesAdded} bidirectional edges.`);
    return true;
  } catch (error) {
    console.error('[Routing] Failed to reload graph cache:', error);
    return false;
  }
}

/**
 * Calculates turn count from a path of nodes
 */
function calculateTurnCount(path) {
  if (path.length < 3) return 0;
  
  let turns = 0;
  for (let i = 0; i < path.length - 2; i++) {
    const p1 = path[i];
    const p2 = path[i+1];
    const p3 = path[i+2];

    const dx1 = p2.x - p1.x;
    const dy1 = p2.y - p1.y;
    const dx2 = p3.x - p2.x;
    const dy2 = p3.y - p2.y;

    const a1 = Math.atan2(dy1, dx1);
    const a2 = Math.atan2(dy2, dx2);

    let diff = Math.abs((a2 - a1) * (180 / Math.PI));
    if (diff > 180) diff = 360 - diff;

    if (diff > 20) {
      turns++;
    }
  }
  return turns;
}

/**
 * Executes A* Pathfinding
 */
function aStar(sourceId, destId) {
  console.log(`[Routing] Initiating A* from ${sourceId} to ${destId}`);
  
  if (routeCache[`${sourceId}-${destId}`]) {
    console.log(`[Routing] Route served from cache`);
    return routeCache[`${sourceId}-${destId}`];
  }

  const { nodes, adjacencyList } = graphCache;
  const startNode = nodes[sourceId];
  const goalNode = nodes[destId];

  if (!startNode || !goalNode) {
    console.log(`[Routing] Missing start/goal node in cache`);
    return null;
  }

  const openSet = [startNode.id];
  const cameFrom = {};
  
  const gScore = {};
  for (let id in nodes) gScore[id] = Infinity;
  gScore[startNode.id] = 0;

  const fScore = {};
  for (let id in nodes) fScore[id] = Infinity;
  fScore[startNode.id] = heuristic(startNode, goalNode);

  while (openSet.length > 0) {
    openSet.sort((a, b) => fScore[a] - fScore[b]);
    const currentId = openSet.shift();

    if (currentId === goalNode.id) {
      const path = [];
      let curr = currentId;
      while (cameFrom[curr]) {
        path.unshift(nodes[curr]);
        curr = cameFrom[curr];
      }
      path.unshift(nodes[startNode.id]);

      const distance = gScore[currentId];
      const nodeCount = path.length;
      const edgeCount = Math.max(0, path.length - 1);
      const turnCount = calculateTurnCount(path);

      const result = {
        distance: Math.round(distance),
        nodeCount,
        edgeCount,
        turnCount,
        path
      };

      console.log(`[Routing] Path found. Dist: ${result.distance}, Nodes: ${nodeCount}`);
      routeCache[`${sourceId}-${destId}`] = result;
      return result;
    }

    const neighbors = adjacencyList[currentId] || [];
    for (let neighbor of neighbors) {
      const neighborId = neighbor.to_id;
      const tentative_gScore = gScore[currentId] + neighbor.distance;

      if (tentative_gScore < gScore[neighborId]) {
        cameFrom[neighborId] = currentId;
        gScore[neighborId] = tentative_gScore;
        fScore[neighborId] = tentative_gScore + heuristic(nodes[neighborId], goalNode);

        if (!openSet.includes(neighborId)) {
          openSet.push(neighborId);
        }
      }
    }
  }

  console.log(`[Routing] Open set exhausted. No valid path exists.`);
  return null;
}

/**
 * Diagnostics algorithm to analyze the structural health of the graph
 */
function getDiagnostics() {
  const { nodes, adjacencyList } = graphCache;
  const nodeIds = Object.keys(nodes);
  
  let totalNodes = nodeIds.length;
  let totalEdges = 0;
  let disconnectedNodes = 0;
  
  // Calculate total edges and disconnected nodes
  nodeIds.forEach(id => {
    const degree = (adjacencyList[id] || []).length;
    totalEdges += degree;
    if (degree === 0) disconnectedNodes++;
  });
  
  // Since edges are bidirectional, divide by 2 for actual unique undirected edges
  totalEdges = totalEdges / 2;

  // BFS to find Connected Components
  let connectedComponents = 0;
  const visited = new Set();
  
  nodeIds.forEach(id => {
    if (!visited.has(id)) {
      connectedComponents++;
      // Run BFS
      const queue = [id];
      visited.add(id);
      
      while(queue.length > 0) {
        const current = queue.shift();
        const neighbors = adjacencyList[current] || [];
        neighbors.forEach(n => {
          if (!visited.has(n.to_id)) {
            visited.add(n.to_id);
            queue.push(n.to_id);
          }
        });
      }
    }
  });

  return {
    totalNodes,
    totalEdges,
    disconnectedNodes,
    connectedComponents
  };
}

module.exports = {
  reloadGraph,
  aStar,
  getDiagnostics,
  getGraphCache: () => graphCache
};
