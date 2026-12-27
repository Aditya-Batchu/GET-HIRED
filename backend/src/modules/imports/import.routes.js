import { Router } from 'express';
import { z } from 'zod';
import { uploadExcelMiddleware } from '../../middlewares/upload.middleware.js';
import { validateRequest } from '../../middlewares/validate.middleware.js';
import * as importController from './import.controller.js';

const router = Router();

const batchIdParamsSchema = z.object({
  batchId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid import batch ID format.'),
});

// Dynamic Excel template with live portal companies dropdown (Column A) + manual column (Column B)
router.get('/templates/companies', importController.downloadCompaniesTemplate);

// Upload & validate preview -> Confirm -> History & Errors
router.post('/preview', uploadExcelMiddleware, importController.previewImport);
router.post(
  '/:batchId/confirm',
  validateRequest({ params: batchIdParamsSchema }),
  importController.confirmImport
);
router.get('/', importController.getImportHistory);
router.get(
  '/:batchId',
  validateRequest({ params: batchIdParamsSchema }),
  importController.getImportBatch
);
router.get(
  '/:batchId/errors',
  validateRequest({ params: batchIdParamsSchema }),
  importController.getImportErrors
);

export default router;
