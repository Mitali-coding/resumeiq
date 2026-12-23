const Resume = require('../models/Resume');
const {
  analyzeResumeMatch,
  improveBulletPoint,
  checkATSFriendliness,
} = require('../services/gemini');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Analyze a resume against a job description (match score, skill gap, suggestions, radar scores)
 * @route   POST /api/resumes/:id/analyze
 * @access  Private
 */
const analyzeResume = async (req, res, next) => {
  try {
    const { jobTitle = 'Untitled Role', jobDescription } = req.body;

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      throw new AppError('Resume not found.', 404);
    }

    const result = await analyzeResumeMatch({
      parsedData: resume.parsedData.toObject(),
      rawText: resume.rawText,
      jobTitle: jobTitle.trim(),
      jobDescription: jobDescription.trim(),
    });

    const newAnalysis = {
      jobTitle: jobTitle.trim() || 'Untitled Role',
      jobDescription: jobDescription.trim(),
      ...result,
    };

    resume.analyses.unshift(newAnalysis);
    await resume.save();

    res.status(201).json({
      success: true,
      message: 'Job match analysis completed.',
      analysis: resume.analyses[0],
      resumeId: resume._id,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Run an ATS-friendliness check on a resume and store the report
 * @route   POST /api/resumes/:id/ats-check
 * @access  Private
 */
const runAtsCheck = async (req, res, next) => {
  try {
    const { jobDescription = '' } = req.body || {};

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      throw new AppError('Resume not found.', 404);
    }

    const report = await checkATSFriendliness({
      parsedData: resume.parsedData.toObject(),
      rawText: resume.rawText,
      jobDescription: jobDescription.trim(),
    });

    resume.atsReport = report;
    await resume.save();

    res.status(200).json({
      success: true,
      message: 'ATS friendliness check completed.',
      atsReport: resume.atsReport,
      resumeId: resume._id,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Rewrite a weak resume bullet point into 3 stronger, metric-driven versions
 * @route   POST /api/ai/improve-bullet
 * @access  Private
 */
const improveBullet = async (req, res, next) => {
  try {
    const { bullet, role = '', context = '' } = req.body;

    const result = await improveBulletPoint({
      bullet: bullet.trim(),
      role: role.trim(),
      context: context.trim(),
    });

    res.status(200).json({
      success: true,
      message: 'Bullet point improved successfully.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get dashboard summary stats and recent analysis history for the logged-in user
 * @route   GET /api/ai/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const resumes = await Resume.find({
      user: req.user._id,
      'recruiterMeta.isRecruiterBatch': { $ne: true },
    })
      .select('fileName fileType parsedData.name parsedData.skills analyses atsReport createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const allAnalyses = [];
    const skillCounts = {};
    let totalScore = 0;

    resumes.forEach((resume) => {
      (resume.parsedData?.skills || []).forEach((skill) => {
        const key = skill.trim();
        if (key) skillCounts[key] = (skillCounts[key] || 0) + 1;
      });

      (resume.analyses || []).forEach((analysis) => {
        totalScore += analysis.matchScore || 0;
        allAnalyses.push({
          _id: analysis._id,
          resumeId: resume._id,
          resumeName: resume.parsedData?.name || resume.fileName,
          fileName: resume.fileName,
          jobTitle: analysis.jobTitle,
          matchScore: analysis.matchScore,
          matchedCount: (analysis.matchedSkills || []).length,
          missingCount: (analysis.missingSkills || []).length,
          createdAt: analysis.createdAt,
        });
      });
    });

    allAnalyses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const topSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    const averageScore = allAnalyses.length > 0 ? Math.round(totalScore / allAnalyses.length) : 0;

    res.status(200).json({
      success: true,
      stats: {
        totalResumes: resumes.length,
        totalAnalyses: allAnalyses.length,
        averageScore,
        topSkills,
      },
      recentAnalyses: allAnalyses.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  analyzeResume,
  runAtsCheck,
  improveBullet,
  getDashboardStats,
};
