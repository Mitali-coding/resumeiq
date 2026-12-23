const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { AppError } = require('../middleware/errorHandler');
const { cleanupFile } = require('../middleware/upload');

/**
 * Normalizes extracted resume text while preserving line breaks
 * so Gemini can accurately distinguish sections and bullet points.
 */
const normalizeText = (text = '') =>
  text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

/**
 * Extracts raw text from an uploaded PDF or DOCX file and deletes the temp file afterward.
 * @param {object} file - Multer file object ({ path, originalname, mimetype, size })
 * @returns {Promise<{ rawText: string, fileType: 'pdf' | 'docx' }>}
 */
const extractTextFromFile = async (file) => {
  if (!file || !file.path) {
    throw new AppError('No file provided for text extraction.', 400);
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const fileType = ext === '.pdf' ? 'pdf' : ext === '.docx' ? 'docx' : null;

  if (!fileType) {
    await cleanupFile(file.path);
    throw new AppError('Unsupported file type. Please upload a PDF or DOCX file.', 400);
  }

  try {
    let rawText = '';

    if (fileType === 'pdf') {
      const buffer = await fs.promises.readFile(file.path);
      const data = await pdfParse(buffer);
      rawText = data.text || '';
    } else {
      const result = await mammoth.extractRawText({ path: file.path });
      rawText = result.value || '';
    }

    rawText = normalizeText(rawText);

    if (rawText.length < 30) {
      throw new AppError(
        'Could not extract sufficient text from this file. If it is a scanned PDF or image-only document, please upload a text-based PDF or DOCX.',
        422
      );
    }

    return { rawText, fileType };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      `Failed to read ${fileType.toUpperCase()} file. Please ensure the file is not corrupted or password-protected.`,
      422
    );
  } finally {
    // Always delete temporary uploaded file after extraction
    await cleanupFile(file.path);
  }
};

module.exports = { extractTextFromFile, normalizeText };
