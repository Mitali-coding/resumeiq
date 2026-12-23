const express = require('express');
const { body } = require('express-validator');
const { improveBullet, getDashboardStats } = require('../controllers/analysisController');
const { protect } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const handleValidation = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardStats);

router.post(
  '/improve-bullet',
  aiLimiter,
  [
    body('bullet')
      .trim()
      .notEmpty()
      .withMessage('Please provide a bullet point to improve.')
      .isLength({ min: 8, max: 1000 })
      .withMessage('Bullet point must be between 8 and 1,000 characters.'),
    body('role').optional().trim().isLength({ max: 150 }),
    body('context').optional().trim().isLength({ max: 500 }),
    handleValidation,
  ],
  improveBullet
);

module.exports = router;
