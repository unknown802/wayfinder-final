require('dotenv').config();

const express = require('express');
const cors    = require('cors');

const config        = require('./config');
const { connectDB } = require('./db');

// Route modules
const locationsRouter  = require('./routes/locations');
const buildingsRouter  = require('./routes/buildings');
const categoriesRouter = require('./routes/categories');
const dashboardRouter  = require('./routes/dashboard');
const landmarksRouter  = require('./routes/landmarks');
const navigationRoutesRouter = require('./routes/navigationRoutes');
const qrCodesRouter          = require('./routes/qrCodes');
const navigationGraphRouter  = require('./routes/navigationGraph');
const feedbackRouter         = require('./routes/feedback');
const aStarService           = require('./services/aStarService');

const app = express();

// ── Global Middleware ────────────────────────────────────────
app.use(cors({
  origin: '*',   // allow admin panel (5173) + user frontend (any port)
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health Check ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🗺️  Campus WayFinder API is running',
    version: '1.0.0',
    environment: config.nodeEnv,
    endpoints: {
      locations:  'GET /locations',
      buildings:  'GET /buildings',
      categories: 'GET /categories',
      dashboard:  'GET /dashboard/stats',
    },
  });
});

// ── API Routes ───────────────────────────────────────────────
app.use('/locations',  locationsRouter);
app.use('/buildings',  buildingsRouter);
app.use('/categories', categoriesRouter);
app.use('/dashboard',  dashboardRouter);
app.use('/landmarks',  landmarksRouter);
app.use('/navigation-routes', navigationRoutesRouter);
app.use('/qr-codes',   qrCodesRouter);
app.use('/api/qrcodes',     qrCodesRouter);
app.use('/api/navigation',  navigationGraphRouter);
app.use('/api/feedback',    feedbackRouter);

// ── 404 Handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ── Global Error Handler ─────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message    = err.message    || 'Internal Server Error';
  console.error(`[${new Date().toISOString()}] ❌  ${statusCode} — ${message}`);
  if (config.nodeEnv === 'development') console.error(err.stack);
  res.status(statusCode).json({
    success: false,
    message,
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });
});

// ── Start Server ─────────────────────────────────────────────
const startServer = async () => {
  await connectDB();
  
  // Load navigation graph cache
  await aStarService.reloadGraph();
  
  app.listen(config.port, () => {
    console.log('');
    console.log('============================================');
    console.log('🗺️   Campus WayFinder Backend');
    console.log('============================================');
    console.log(`   Environment : ${config.nodeEnv}`);
    console.log(`   Server URL  : http://localhost:${config.port}`);
    console.log(`   Locations   : http://localhost:${config.port}/locations`);
    console.log(`   Buildings   : http://localhost:${config.port}/buildings`);
    console.log(`   Categories  : http://localhost:${config.port}/categories`);
    console.log(`   Dashboard   : http://localhost:${config.port}/dashboard/stats`);
    console.log('============================================');
    console.log('');
  });
};

startServer();
