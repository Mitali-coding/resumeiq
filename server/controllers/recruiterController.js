const crypto = require('crypto');
const Resume = require('../models/Resume');
const { extractTextFromFile } = require('../services/extractText');
const { parseResumeText, analyzeResumeMatch } = require('../services/gemini');
const { cleanupFiles } = require('../middleware/upload');
const { AppError } = require('../middleware/errorHandler');

/**
 * Escapes a value safely for CSV output.
 */
const csvEscape = (value) => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * @desc    Upload multiple resumes against ONE job description, parse & rank them with Gemini
 * @route   POST /api/recruiter/rank
 * @access  Private (recruiter only)
 */
const rankCandidates = async (req, res, next) => {
  const files = req.files || [];

  try {
    const { jobTitle = 'Open Position', jobDescription = '' } = req.body;

    if (!files.length) {
      throw new AppError('Please upload at least one PDF or DOCX resume.', 400);
    }

    const cleanJD = jobDescription.trim();
    if (cleanJD.length < 30) {
      await cleanupFiles(files);
      throw new AppError('Job description must be at least 30 characters long.', 400);
    }

    const cleanTitle = jobTitle.trim() || 'Open Position';
    const batchId = crypto.randomUUID();
    const candidates = [];
    const failedFiles = [];

    // Process sequentially to respect Gemini rate limits cleanly
    for (const file of files) {
      try {
        const { rawText, fileType } = await extractTextFromFile(file);
        const parsedData = await parseResumeText(rawText);
        const match = await analyzeResumeMatch({
          parsedData,
          rawText,
          jobTitle: cleanTitle,
          jobDescription: cleanJD,
        });

        const resume = await Resume.create({
          user: req.user._id,
          fileName: file.originalname,
          fileType,
          fileSize: file.size || 0,
          rawText,
          parsedData,
          analyses: [
            {
              jobTitle: cleanTitle,
              jobDescription: cleanJD,
              ...match,
            },
          ],
          recruiterMeta: {
            isRecruiterBatch: true,
            batchId,
            jobTitle: cleanTitle,
            jobDescription: cleanJD,
            status: 'pending',
            matchScore: match.matchScore,
            matchedSkills: match.matchedSkills,
            missingSkills: match.missingSkills,
            summaryNote: match.overallFeedback,
          },
        });

        const obj = resume.toJSON();
        delete obj.rawText;
        candidates.push(obj);
      } catch (err) {
        failedFiles.push({
          fileName: file.originalname,
          reason: err.message || 'Failed to parse or analyze file.',
        });
      }
    }

    if (candidates.length === 0) {
      throw new AppError(
        'None of the uploaded resumes could be processed. Please verify the files are valid text-based PDF/DOCX documents.',
        422,
        failedFiles
      );
    }

    candidates.sort(
      (a, b) => (b.recruiterMeta?.matchScore || 0) - (a.recruiterMeta?.matchScore || 0)
    );

    res.status(201).json({
      success: true,
      message: `Ranked ${candidates.length} candidate${candidates.length === 1 ? '' : 's'}${
        failedFiles.length ? ` (${failedFiles.length} failed)` : ''
      }.`,
      batchId,
      jobTitle: cleanTitle,
      count: candidates.length,
      candidates,
      failedFiles,
    });
  } catch (err) {
    next(err);
  } finally {
    // Guarantee no orphaned temp files remain even on unexpected errors
    await cleanupFiles(files);
  }
};

/**
 * @desc    List and filter ranked candidates for the authenticated recruiter
 * @route   GET /api/recruiter/candidates
 * @access  Private (recruiter only)
 */
const getCandidates = async (req, res, next) => {
  try {
    const {
      batchId = '',
      minScore = '',
      skill = '',
      status = '',
      search = '',
    } = req.query;

    const filter = {
      user: req.user._id,
      'recruiterMeta.isRecruiterBatch': true,
    };

    if (batchId.trim()) {
      filter['recruiterMeta.batchId'] = batchId.trim();
    }

    if (status && ['pending', 'shortlisted', 'rejected'].includes(status)) {
      filter['recruiterMeta.status'] = status;
    }

    if (minScore !== '' && !Number.isNaN(Number(minScore))) {
      filter['recruiterMeta.matchScore'] = { $gte: Math.max(0, Math.min(100, Number(minScore))) };
    }

    if (skill.trim()) {
      const skillRegex = new RegExp(skill.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { 'parsedData.skills': skillRegex },
          { 'recruiterMeta.matchedSkills': skillRegex },
        ],
      });
    }

    if (search.trim()) {
      const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { 'parsedData.name': searchRegex },
          { 'parsedData.email': searchRegex },
          { fileName: searchRegex },
          { 'recruiterMeta.jobTitle': searchRegex },
          { 'parsedData.skills': searchRegex },
        ],
      });
    }

    const candidates = await Resume.find(filter)
      .select('-rawText')
      .sort({ 'recruiterMeta.matchScore': -1, createdAt: -1 })
      .lean();

    // Collect distinct batches so recruiter UI can filter by job batch
    const batchesAgg = await Resume.aggregate([
      {
        $match: {
          user: req.user._id,
          'recruiterMeta.isRecruiterBatch': true,
        },
      },
      {
        $group: {
          _id: '$recruiterMeta.batchId',
          jobTitle: { $first: '$recruiterMeta.jobTitle' },
          count: { $sum: 1 },
          avgScore: { $avg: '$recruiterMeta.matchScore' },
          createdAt: { $max: '$createdAt' },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    const batches = batchesAgg.map((b) => ({
      batchId: b._id,
      jobTitle: b.jobTitle || 'Untitled Role',
      count: b.count,
      avgScore: Math.round(b.avgScore || 0),
      createdAt: b.createdAt,
    }));

    res.status(200).json({
      success: true,
      count: candidates.length,
      candidates,
      batches,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update candidate shortlist/reject status
 * @route   PATCH /api/recruiter/candidates/:id/status
 * @access  Private (recruiter only)
 */
const updateCandidateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const candidate = await Resume.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        'recruiterMeta.isRecruiterBatch': true,
      },
      { $set: { 'recruiterMeta.status': status } },
      { new: true, runValidators: true }
    ).select('-rawText');

    if (!candidate) {
      throw new AppError('Candidate not found.', 404);
    }

    res.status(200).json({
      success: true,
      message: `Candidate marked as ${status}.`,
      candidate,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a recruiter candidate record
 * @route   DELETE /api/recruiter/candidates/:id
 * @access  Private (recruiter only)
 */
const deleteCandidate = async (req, res, next) => {
  try {
    const candidate = await Resume.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
      'recruiterMeta.isRecruiterBatch': true,
    });

    if (!candidate) {
      throw new AppError('Candidate not found.', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Candidate removed successfully.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Export ranked candidates list as CSV
 * @route   GET /api/recruiter/export
 * @access  Private (recruiter only)
 */
const exportCandidatesCSV = async (req, res, next) => {
  try {
    const { batchId = '', status = '' } = req.query;

    const filter = {
      user: req.user._id,
      'recruiterMeta.isRecruiterBatch': true,
    };

    if (batchId.trim()) filter['recruiterMeta.batchId'] = batchId.trim();
    if (status && ['pending', 'shortlisted', 'rejected'].includes(status)) {
      filter['recruiterMeta.status'] = status;
    }

    const candidates = await Resume.find(filter)
      .select('fileName parsedData recruiterMeta createdAt')
      .sort({ 'recruiterMeta.matchScore': -1 })
      .lean();

    const headers = [
      'Rank',
      'Name',
      'Email',
      'Phone',
      'Job Title',
      'Match Score',
      'Status',
      'Matched Skills',
      'Missing Skills',
      'File Name',
      'Analyzed At',
    ];

    const rows = candidates.map((c, idx) => [
      idx + 1,
      c.parsedData?.name || 'Unknown',
      c.parsedData?.email || '',
      c.parsedData?.phone || '',
      c.recruiterMeta?.jobTitle || '',
      c.recruiterMeta?.matchScore ?? 0,
      c.recruiterMeta?.status || 'pending',
      (c.recruiterMeta?.matchedSkills || []).join('; '),
      (c.recruiterMeta?.missingSkills || []).join('; '),
      c.fileName,
      new Date(c.createdAt).toISOString(),
    ]);

    const csvContent = [
      headers.map(csvEscape).join(','),
      ...rows.map((row) => row.map(csvEscape).join(',')),
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="resumeiq-candidates.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  rankCandidates,
  getCandidates,
  updateCandidateStatus,
  deleteCandidate,
  exportCandidatesCSV,
};
