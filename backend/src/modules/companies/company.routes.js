import { Router } from 'express';
import { validateRequest } from '../../middlewares/validate.middleware.js';
import * as companyController from './company.controller.js';
import {
  createCompanySchema,
  listCompaniesQuerySchema,
  objectIdParamsSchema,
  updateCompanySchema,
  updateCompanyStatusSchema,
} from './company.validation.js';

const router = Router();

// NOTE: Auth & permission-group middleware will attach here in Phase 2.
router.get('/options', companyController.getCompanyOptions);
router.get('/', validateRequest({ query: listCompaniesQuerySchema }), companyController.getCompanies);
router.get('/:id', validateRequest({ params: objectIdParamsSchema }), companyController.getCompany);
router.post('/', validateRequest({ body: createCompanySchema }), companyController.createCompany);
router.patch(
  '/:id',
  validateRequest({ params: objectIdParamsSchema, body: updateCompanySchema }),
  companyController.updateCompany
);
router.patch(
  '/:id/status',
  validateRequest({ params: objectIdParamsSchema, body: updateCompanyStatusSchema }),
  companyController.changeCompanyStatus
);

export default router;
