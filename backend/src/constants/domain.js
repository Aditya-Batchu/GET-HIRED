export const COMPANY_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
});

export const OFFERING_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  CLOSED: 'CLOSED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  ARCHIVED: 'ARCHIVED',
});

export const OPPORTUNITY_TYPES = Object.freeze([
  'Full-Time',
  'Internship',
  'Internship + PPO',
  'Contract',
]);

export const WORK_MODES = Object.freeze([
  'On-Site',
  'Hybrid',
  'Remote',
]);

export const IMPORT_TYPES = Object.freeze({
  COMPANY_OFFERINGS: 'company-offerings',
});

export const BATCH_STATUS = Object.freeze({
  PREVIEWED: 'PREVIEWED',
  CONFIRMED: 'CONFIRMED',
  PARTIAL: 'PARTIAL',
  FAILED: 'FAILED',
});

export const ROW_RESOLUTION_STATUS = Object.freeze({
  MATCHED_EXISTING: 'MATCHED_EXISTING',
  NEW_COMPANY: 'NEW_COMPANY',
  DUPLICATE_OFFERING: 'DUPLICATE_OFFERING',
  INVALID: 'INVALID',
});
