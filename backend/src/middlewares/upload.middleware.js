import multer from 'multer';
import path from 'node:path';
import { env } from '../config/env.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_EXTENSIONS = new Set(['.xlsx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

const storage = multer.memoryStorage();

function excelFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
  const isAllowedMime = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!isAllowedExt || !isAllowedMime) {
    return cb(
      new ApiError(HTTP_STATUS.BAD_REQUEST, 'Only .xlsx Excel files are supported for import.')
    );
  }

  return cb(null, true);
}

export const uploadExcelMiddleware = multer({
  storage,
  fileFilter: excelFileFilter,
  limits: {
    fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024,
    files: 1,
  },
}).single('file');
