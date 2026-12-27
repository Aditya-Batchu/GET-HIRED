import mongoose from 'mongoose';
import { OFFERING_STATUS, OPPORTUNITY_TYPES, WORK_MODES } from '../../constants/domain.js';
import { normalizeKey, normalizeText } from '../../utils/pagination.js';

const eligibilitySchema = new mongoose.Schema(
  {
    academicYears: {
      type: [Number],
      default: [],
    },
    branches: {
      type: [String],
      default: [],
    },
    minCGPA: {
      type: Number,
      default: null,
      min: 0,
      max: 10,
    },
    maxActiveBacklogs: {
      type: Number,
      default: null,
      min: 0,
    },
    graduationYears: {
      type: [Number],
      default: [],
    },
  },
  { _id: false }
);

const jobOfferingSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedTitle: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    opportunityType: {
      type: String,
      enum: OPPORTUNITY_TYPES,
      default: 'Full-Time',
    },
    applicationLink: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'On-Site',
    },
    CTC: {
      type: String,
      trim: true,
      default: '',
    },
    stipend: {
      type: String,
      trim: true,
      default: '',
    },
    deadline: {
      type: Date,
      default: null,
    },
    eligibility: {
      type: eligibilitySchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: Object.values(OFFERING_STATUS),
      default: OFFERING_STATUS.DRAFT,
      index: true,
    },
    uploadBatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadBatch',
      default: null,
      index: true,
    },
    companySourceColumn: {
      type: String,
      enum: ['LISTED_PORTAL', 'MANUAL_UNLISTED', 'MANUAL_FORM'],
      default: 'MANUAL_FORM',
    },
  },
  {
    collection: 'jobOfferings',
    timestamps: true,
  }
);

jobOfferingSchema.pre('validate', function syncNormalizedTitle() {
  if (this.jobTitle) {
    this.jobTitle = normalizeText(this.jobTitle);
    this.normalizedTitle = normalizeKey(this.jobTitle);
  }
});

jobOfferingSchema.index({ companyId: 1, normalizedTitle: 1, opportunityType: 1, deadline: 1 });

export const JobOffering = mongoose.model('JobOffering', jobOfferingSchema);
