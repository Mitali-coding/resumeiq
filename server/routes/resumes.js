const express = require('express');
const { body, param } = require('express-validator');
const {
  uploadResume,
  getResumes,
  getResumeById,
  updateResume,
  deleteResume,
} = require('../controllers/resumeController');
const { analyzeResume, runAtsCheck } = require('../controllers/analysisController');
const { protect } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/rateLimiter');
const handleValidation = require('../middleware/validate');

const router = express.Router();

const idValidation = [
  param('id').isMongoId().withMessage('Invalid resume ID format'),
  handleValidation,
];

const analyzeValidation = [
  param('id').isMongoId().withMessage('Invalid resume ID format'),
  body('jobTitle')
    .optional()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Job title cannot exceed 150 characters'),
  body('jobDescription')
    .trim()
    .notEmpty()
    .withMessage('Job description is required')
    .isLength({ min: 30, max: 15000 })
    .withMessage('Job description must be between 30 and 15,000 characters'),
  handleValidation,
];

const atsValidation = [
  param('id').isMongoId().withMessage('Invalid resume ID format'),
  body('jobDescription').optional().trim().isLength({ max: 10000 }),
  handleValidation,
];

// All resume routes require authentication
router.use(protect);

// Upload & parse resume with Gemini (rate limited)
router.post('/upload', aiLimiter, uploadSingle, uploadResume);

// AI analysis endpoints (rate limited)
router.post('/:id/analyze', aiLimiter, analyzeValidation, analyzeResume);
router.post('/:id/ats-check', aiLimiter, atsValidation, runAtsCheck);

// CRUD routes
router.get('/', getResumes);
router.get('/:id', idValidation, getResumeById);
router.put('/:id', idValidation, updateResume);
router.delete('/:id', idValidation, deleteResume);

module.exports = router;
