import mongoose from 'mongoose';
import { BATCH_STATUS, IMPORT_TYPES, ROW_RESOLUTION_STATUS } from '../../constants/domain.js';

const rowErrorSchema = new mongoose.Schema(
  {
    rowNumber: { type: Number, required: true },
    column: { type: String, default: '' },
    value: { type: String, default: '' },
    message: { type: String, required: true },
  },
  { _id: false }
);

const previewRowSchema = new mongoose.Schema(
  {
    rowNumber: { type: Number, required: true },
    listedCompanyInput: { type: String, default: '' },
    manualCompanyInput: { type: String, default: '' },
    companySource: {
      type: String,
      enum: ['LISTED_PORTAL', 'MANUAL_UNLISTED', 'NONE'],
      default: 'NONE',
    },
    resolvedCompanyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    resolvedCompanyCode: { type: String, default: '' },
    resolvedCompanyName: { type: String, default: '' },
    resolutionStatus: {
      type: String,
      enum: Object.values(ROW_RESOLUTION_STATUS),
      required: true,
    },
    validationErrors: { type: [String], default: [] },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const uploadBatchSchema = new mongoose.Schema(
  {
    importType: {
      type: String,
      enum: Object.values(IMPORT_TYPES),
      default: IMPORT_TYPES.COMPANY_OFFERINGS,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(BATCH_STATUS),
      default: BATCH_STATUS.PREVIEWED,
      index: true,
    },
    totalRows: { type: Number, default: 0 },
    validRows: { type: Number, default: 0 },
    invalidRows: { type: Number, default: 0 },
    matchedExistingCount: { type: Number, default: 0 },
    newCompaniesDetectedCount: { type: Number, default: 0 },
    newCompaniesCreatedCount: { type: Number, default: 0 },
    createdCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    rowErrors: { type: [rowErrorSchema], default: [] },
    previewRows: { type: [previewRowSchema], default: [] },
    confirmedAt: { type: Date, default: null },
  },
  {
    collection: 'uploadBatches',
    timestamps: true,
  }
);

export const UploadBatch = mongoose.model('UploadBatch', uploadBatchSchema);
