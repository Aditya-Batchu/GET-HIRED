import { z } from 'zod';
import { COMPANY_STATUS } from '../../constants/domain.js';

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value.startsWith('http') ? value : `https://${value}`);
        return ['http:', 'https:'].includes(parsed.protocol);
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid website URL (e.g., https://example.com).' }
  );

export const objectIdParamsSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid ID format'),
});

export const createCompanySchema = z.object({
  companyCode: z
    .string()
    .trim()
    .min(2, 'Company code must be at least 2 characters.')
    .max(30, 'Company code must be at most 30 characters.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Company code can only contain letters, numbers, _ and -.'),
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters.')
    .max(120, 'Company name must be at most 120 characters.'),
  website: optionalUrlSchema,
  industry: z.string().trim().max(80).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  logo: optionalUrlSchema,
  status: z.enum([COMPANY_STATUS.ACTIVE, COMPANY_STATUS.INACTIVE]).optional(),
});

export const updateCompanySchema = createCompanySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const updateCompanyStatusSchema = z.object({
  status: z.enum([COMPANY_STATUS.ACTIVE, COMPANY_STATUS.INACTIVE]),
});

export const listCompaniesQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  status: z.enum(['ALL', COMPANY_STATUS.ACTIVE, COMPANY_STATUS.INACTIVE]).optional().default('ALL'),
  page: z.string().optional(),
  limit: z.string().optional(),
});
