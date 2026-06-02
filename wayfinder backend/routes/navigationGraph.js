const express = require('express');
const router  = express.Router();
const { 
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
} = require('../controllers/navigationGraphController');

router.get('/graph', getNavigationGraph);
router.post('/reload-graph', reloadGraphEndpoint);

// Route endpoints — order matters: specific paths before parameterised ones
router.get('/route/debug', getRouteDebug);
router.post('/route/validate', validateRoute);
router.get('/route', getRoute);

router.post('/nodes', addNode);
router.put('/nodes/:id', updateNode);
router.delete('/nodes/:id', deleteNode);

router.post('/edges', addEdge);
router.delete('/edges/:id', deleteEdge);

module.exports = router;

