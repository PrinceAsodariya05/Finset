require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const Transaction = require('./models/Transaction');

// Initialize Express app
const app = express();

// --- Middleware ---

// Security headers (helmet)
app.use(helmet());

// CORS - explicit allowlist from env
const defaultOrigins = process.env.NODE_ENV === 'production'
  ? ['https://finset-pi.vercel.app']
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000', 'https://finset-pi.vercel.app'];
const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim()).filter(Boolean)
  : [];
const allowedOrigins = [...new Set([...defaultOrigins, ...configuredOrigins])];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this origin does not allow access.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
}));

// Rate limiting for all routes
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { error: 'Too many API requests. Please wait a few minutes before trying again.' },
});
app.use(globalLimiter);

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);

// --- Health Check Endpoint (GET /health) ---
app.get('/health', async (req, res) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : dbState === 3 ? 'disconnecting' : 'disconnected';

    res.status(200).json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        host: mongoose.connection.host,
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
    });
  }
});

// --- 404 Handler ---
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// --- Global Error Handler ---
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error.',
  });
});

// --- Database Connection & Server Start ---
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/finset', {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    const transactionsCollection = Transaction.collection;
    const collectionExists = await mongoose.connection.db
      .listCollections({ name: transactionsCollection.name }, { nameOnly: true })
      .hasNext();
    if (collectionExists) {
      const indexes = await transactionsCollection.indexes();
      const importHashIndex = indexes.find(index =>
        index.key.userId === 1 && index.key.importHash === 1
      );
      const partialFilter = importHashIndex && importHashIndex.partialFilterExpression;
      if (importHashIndex && (!partialFilter || !partialFilter.importHash || partialFilter.importHash.$type !== 'string')) {
        await transactionsCollection.dropIndex(importHashIndex.name);
      }
    }
    await Transaction.createIndexes();

    console.log('MongoDB connected successfully');

    app.listen(PORT, () => {
      console.log(`Finset Backend running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
