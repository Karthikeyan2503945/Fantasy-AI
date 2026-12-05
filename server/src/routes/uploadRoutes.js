import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { authenticateToken } from '../middleware/auth.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const router = express.Router();

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB per file
const MAX_FILES_PER_UPLOAD = 5;
const MAX_EXTRACTED_CHARS = 12000;

const ALLOWED_EXTENSION_MIMES = new Map([
  ['.txt', new Set(['text/plain'])],
  ['.md', new Set(['text/markdown', 'text/x-markdown', 'text/plain'])],
  ['.csv', new Set(['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel'])],
  ['.json', new Set(['application/json', 'text/json', 'text/plain'])],
  ['.pdf', new Set(['application/pdf'])],
  [
    '.docx',
    new Set([
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ]),
  ],
  ['.png', new Set(['image/png'])],
  ['.jpg', new Set(['image/jpeg'])],
  ['.jpeg', new Set(['image/jpeg'])],
  ['.webp', new Set(['image/webp'])],
]);

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function validateUploadCandidate(file) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (ext === '.svg' || mime.includes('svg') || mime.includes('executable') || mime.includes('msdownload')) {
    return 'SVG and executable file formats are blocked for security.';
  }

  const allowedMimes = ALLOWED_EXTENSION_MIMES.get(ext);
  if (!allowedMimes || !allowedMimes.has(mime)) {
    return `Unsupported file type (${ext || 'unknown'} / ${mime || 'unknown'}). Allowed: .txt, .md, .csv, .json, .pdf, .docx, .png, .jpg, .webp.`;
  }

  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_UPLOAD,
  },
  fileFilter: (req, file, cb) => {
    const errorMsg = validateUploadCandidate(file);
    if (errorMsg) {
      const err = new Error(errorMsg);
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

async function extractTextAttachment(file, ext) {
  let rawText = '';

  if (ext === '.pdf') {
    const parsed = await pdfParse(file.buffer);
    rawText = String(parsed?.text || '');
  } else if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    rawText = String(result?.value || '');
  } else {
    rawText = file.buffer.toString('utf8');
  }

  const cleaned = rawText.replace(/\u0000/g, '').trim();
  const truncated = cleaned.length > MAX_EXTRACTED_CHARS;
  const extractedText = truncated
    ? `${cleaned.slice(0, MAX_EXTRACTED_CHARS)}\n\n[Truncated after ${MAX_EXTRACTED_CHARS} characters to fit token budget]`
    : cleaned;

  return {
    id: crypto.randomUUID(),
    kind: 'text',
    name: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    extractedText,
    charCount: extractedText.length,
    truncated,
  };
}

/**
 * POST /api/uploads
 * Validates file allowlist + 8 MB size limit, extracts document text (PDF/DOCX/TXT/MD/CSV/JSON),
 * and prepares multimodal image payloads cleanly without exposing platform secrets.
 */
router.post('/', authenticateToken, (req, res) => {
  const uploader = upload.array('files', MAX_FILES_PER_UPLOAD);

  uploader(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            error: `Each attached file must be under ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
          });
        }
        return res.status(400).json({ error: err.message });
      }
      return res.status(err.statusCode || 400).json({
        error: err.message || 'Invalid file upload.',
      });
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please select at least one file to upload.' });
    }

    try {
      const processed = [];
      for (const file of files) {
        const ext = path.extname(file.originalname || '').toLowerCase();

        if (IMAGE_EXTENSIONS.has(ext)) {
          // Guard against disguised SVG XML inside an image extension
          const head = file.buffer.subarray(0, 256).toString('utf8').toLowerCase();
          if (head.includes('<svg')) {
            return res.status(400).json({
              error: `Rejected "${file.originalname}": SVG markup is not allowed.`,
            });
          }

          const base64Data = file.buffer.toString('base64');
          processed.push({
            id: crypto.randomUUID(),
            kind: 'image',
            name: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            base64Data,
            dataUrl: `data:${file.mimetype};base64,${base64Data}`,
          });
        } else {
          const textItem = await extractTextAttachment(file, ext);
          processed.push(textItem);
        }
      }

      return res.status(201).json({
        success: true,
        attachments: processed,
      });
    } catch (parseErr) {
      console.error('[Upload Parse Error]', parseErr.message);
      return res.status(422).json({
        error: `Unable to extract readable content from uploaded file: ${parseErr.message}`,
      });
    }
  });
});

export default router;
