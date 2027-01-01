const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  getTransactions,
  addTransaction,
  updateTransaction,
  softDeleteTransaction,
  restoreTransaction,
  getSafeToSpend,
  compareMonths,
  importCSV
} = require('../controllers/transactionController');
const { verifyToken } = require('../middleware/auth');
const { quickAddLimiter } = require('../middleware/rateLimiter');

// Configure Multer for memory storage (CSV imports)
const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.mimetype === 'application/vnd.ms-excel' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed for statement import.'));
    }
  }
});

// All transaction routes require authentication
router.use(verifyToken);

router.get('/', getTransactions);
router.post('/', quickAddLimiter, addTransaction);
router.get('/safe-to-spend', getSafeToSpend);
router.get('/compare-month', compareMonths);
router.post('/import-csv', upload.single('file'), importCSV);
router.delete('/:id', softDeleteTransaction);
router.patch('/:id/restore', restoreTransaction);
router.patch('/:id', updateTransaction);

module.exports = router;
