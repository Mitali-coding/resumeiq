const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { AppError } = require('./errorHandler');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);

// Ensure temporary uploads directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${baseName}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isValidMime = ALLOWED_MIME_TYPES.has(file.mimetype);
  const isValidExt = ALLOWED_EXTENSIONS.has(ext);

  if (!isValidMime || !isValidExt) {
    return cb(
      new AppError('Invalid file type. Only PDF (.pdf) and DOCX (.docx) files are allowed.', 400),
      false
    );
  }
  return cb(null, true);
};

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 20,
  },
});

/**
 * Safely deletes a temporary uploaded file from disk.
 * Never throws so it can always be used inside finally blocks.
 */
const cleanupFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`Warning: Failed to delete temp file ${filePath}:`, err.message);
    }
  }
};

/**
 * Safely cleans up an array of multer file objects.
 */
const cleanupFiles = async (files = []) => {
  await Promise.all(files.map((file) => cleanupFile(file?.path)));
};

const uploadSingle = uploader.single('resume');
const uploadMultiple = uploader.array('resumes', 20);

module.exports = {
  uploadSingle,
  uploadMultiple,
  cleanupFile,
  cleanupFiles,
  UPLOAD_DIR,
  MAX_FILE_SIZE,
};
