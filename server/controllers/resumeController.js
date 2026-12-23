const Resume = require('../models/Resume');
const { extractTextFromFile } = require('../services/extractText');
const { parseResumeText, normalizeParsedData } = require('../services/gemini');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Upload a PDF/DOCX resume, extract text, parse with Gemini, and save to DB
 * @route   POST /api/resumes/upload
 * @access  Private
 */
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('Please upload a PDF or DOCX resume file.', 400);
    }

    const { rawText, fileType } = await extractTextFromFile(req.file);
    const parsedData = await parseResumeText(rawText);

    const resume = await Resume.create({
      user: req.user._id,
      fileName: req.file.originalname,
      fileType,
      fileSize: req.file.size || 0,
      rawText,
      parsedData,
    });

    res.status(201).json({
      success: true,
      message: 'Resume uploaded and parsed successfully.',
      resume,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all resumes for the authenticated user (supports search)
 * @route   GET /api/resumes
 * @access  Private
 */
const getResumes = async (req, res, next) => {
  try {
    const { search = '', includeRecruiter = 'false' } = req.query;

    const filter = { user: req.user._id };
    if (includeRecruiter !== 'true') {
      filter['recruiterMeta.isRecruiterBatch'] = { $ne: true };
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fileName: regex },
        { 'parsedData.name': regex },
        { 'parsedData.skills': regex },
        { 'analyses.jobTitle': regex },
      ];
    }

    const resumes = await Resume.find(filter)
      .select('-rawText')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: resumes.length,
      resumes,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get a single resume owned by the authenticated user
 * @route   GET /api/resumes/:id
 * @access  Private
 */
const getResumeById = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      throw new AppError('Resume not found.', 404);
    }

    res.status(200).json({
      success: true,
      resume,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update parsed data fields of a resume owned by the authenticated user
 * @route   PUT /api/resumes/:id
 * @access  Private
 */
const updateResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      throw new AppError('Resume not found.', 404);
    }

    const incomingParsed = req.body.parsedData || req.body;
    resume.parsedData = normalizeParsedData({
      ...resume.parsedData.toObject(),
      ...incomingParsed,
    });

    await resume.save();

    res.status(200).json({
      success: true,
      message: 'Resume updated successfully.',
      resume,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a resume owned by the authenticated user
 * @route   DELETE /api/resumes/:id
 * @access  Private
 */
const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      throw new AppError('Resume not found.', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Resume deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadResume,
  getResumes,
  getResumeById,
  updateResume,
  deleteResume,
};
