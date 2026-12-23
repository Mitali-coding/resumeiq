const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    field: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    gpa: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, default: '' },
    role: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    highlights: [{ type: String, trim: true }],
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    technologies: [{ type: String, trim: true }],
    link: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const parsedDataSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    links: [{ type: String, trim: true }],
    summary: { type: String, trim: true, default: '' },
    skills: [{ type: String, trim: true }],
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    certifications: [{ type: String, trim: true }],
  },
  { _id: false }
);

const suggestionSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, required: true },
    description: { type: String, trim: true, required: true },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
  },
  { _id: false }
);

const sectionScoresSchema = new mongoose.Schema(
  {
    summary: { type: Number, min: 0, max: 100, default: 0 },
    skills: { type: Number, min: 0, max: 100, default: 0 },
    experience: { type: Number, min: 0, max: 100, default: 0 },
    education: { type: Number, min: 0, max: 100, default: 0 },
    projects: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    jobTitle: { type: String, trim: true, default: 'Untitled Role' },
    jobDescription: { type: String, required: true },
    matchScore: { type: Number, min: 0, max: 100, required: true },
    matchedSkills: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    suggestions: { type: [suggestionSchema], default: [] },
    keywordSuggestions: [{ type: String, trim: true }],
    sectionScores: { type: sectionScoresSchema, default: () => ({}) },
    overallFeedback: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

const atsIssueSchema = new mongoose.Schema(
  {
    category: { type: String, trim: true, required: true },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      default: 'warning',
    },
    message: { type: String, trim: true, required: true },
    fix: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const atsReportSchema = new mongoose.Schema(
  {
    score: { type: Number, min: 0, max: 100, default: 0 },
    summary: { type: String, trim: true, default: '' },
    issues: { type: [atsIssueSchema], default: [] },
    checkedAt: { type: Date, default: null },
  },
  { _id: false }
);

const recruiterMetaSchema = new mongoose.Schema(
  {
    isRecruiterBatch: { type: Boolean, default: false },
    batchId: { type: String, trim: true, default: null },
    jobTitle: { type: String, trim: true, default: '' },
    jobDescription: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'shortlisted', 'rejected'],
      default: 'pending',
    },
    matchScore: { type: Number, min: 0, max: 100, default: 0 },
    matchedSkills: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    summaryNote: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    rawText: {
      type: String,
      required: [true, 'Extracted resume text is required'],
    },
    parsedData: {
      type: parsedDataSchema,
      default: () => ({}),
    },
    analyses: {
      type: [analysisSchema],
      default: [],
    },
    atsReport: {
      type: atsReportSchema,
      default: null,
    },
    recruiterMeta: {
      type: recruiterMetaSchema,
      default: () => ({ isRecruiterBatch: false }),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for fast dashboard and recruiter queries
resumeSchema.index({ user: 1, createdAt: -1 });
resumeSchema.index({ user: 1, 'recruiterMeta.isRecruiterBatch': 1, 'recruiterMeta.batchId': 1 });
resumeSchema.index({ 'parsedData.skills': 1 });

module.exports = mongoose.model('Resume', resumeSchema);
