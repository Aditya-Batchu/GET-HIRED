import mongoose from 'mongoose';
import { COMPANY_STATUS } from '../../constants/domain.js';
import { normalizeKey, normalizeText } from '../../utils/pagination.js';

const companySchema = new mongoose.Schema(
  {
    companyCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedName: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    logo: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(COMPANY_STATUS),
      default: COMPANY_STATUS.ACTIVE,
      index: true,
    },
    source: {
      type: String,
      enum: ['MANUAL', 'EXCEL_IMPORT'],
      default: 'MANUAL',
    },
  },
  {
    collection: 'rgukt_master_companies',
    timestamps: true,
  }
);

companySchema.pre('validate', function syncNormalizedName() {
  if (this.companyName) {
    this.companyName = normalizeText(this.companyName);
    this.normalizedName = normalizeKey(this.companyName);
  }
  if (this.companyCode) {
    this.companyCode = normalizeText(this.companyCode).toUpperCase().replace(/\s+/g, '_');
  }
});

companySchema.index({ companyName: 'text', companyCode: 'text', industry: 'text', location: 'text' });

export const Company = mongoose.model('Company', companySchema);
