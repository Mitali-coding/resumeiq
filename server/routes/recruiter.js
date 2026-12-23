const express = require('express');
const { body, param } = require('express-validator');
const {
  rankCandidates,
  getCandidates,
  updateCandidateStatus,
  deleteCandidate,
  exportCandidatesCSV,
} = require('../controllers/recruiterController');
const { protect, authorize } = require('../middleware/auth');
const { uploadMultiple } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/rateLimiter');
const handleValidation = require('../middleware/validate');

const router = express.Router();

// All recruiter endpoints require authentication and the 'recruiter' role
router.use(protect, authorize('recruiter'));

// Upload & rank multiple resumes against one JD (AI rate-limited)
router.post('/rank', aiLimiter, uploadMultiple, rankCandidates);

// List, filter, and export candidates
router.get('/candidates', getCandidates);
router.get('/export', exportCandidatesCSV);

// Update candidate status (pending | shortlisted | rejected)
router.patch(
  '/candidates/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid candidate ID format'),
    body('status')
      .isIn(['pending', 'shortlisted', 'rejected'])
      .withMessage('Status must be pending, shortlisted, or rejected'),
    handleValidation,
  ],
  updateCandidateStatus
);

// Remove a candidate from pipeline
router.delete(
  '/candidates/:id',
  [
    param('id').isMongoId().withMessage('Invalid candidate ID format'),
    handleValidation,
  ],
  deleteCandidate
);

module.exports = router;
