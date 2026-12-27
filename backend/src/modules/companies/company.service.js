import { COMPANY_STATUS } from '../../constants/domain.js';
import { HTTP_STATUS } from '../../constants/httpStatus.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  normalizeKey,
  normalizeText,
  parsePagination,
} from '../../utils/pagination.js';
import { Company } from './company.model.js';

export async function generateUniqueCompanyCode(companyName, existingCodesSet = null) {
  const cleaned = normalizeText(companyName)
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  let base =
    words.length >= 2
      ? words
          .slice(0, 4)
          .map((w) => w.slice(0, 3))
          .join('')
      : (words[0] || 'CMP').slice(0, 8);

  if (base.length < 2) {
    base = 'CMP';
  }

  let candidate = base.slice(0, 12);
  let suffix = 1;

  while (true) {
    const takenInSet = existingCodesSet ? existingCodesSet.has(candidate) : false;
    const takenInDb = takenInSet ? true : Boolean(await Company.exists({ companyCode: candidate }));

    if (!takenInDb) {
      if (existingCodesSet) {
        existingCodesSet.add(candidate);
      }
      return candidate;
    }

    suffix += 1;
    const suffixText = String(suffix);
    candidate = `${base.slice(0, 12 - suffixText.length)}${suffixText}`;
  }
}

export async function listCompanies(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 50, maxLimit: 200 });
  const filter = {};

  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ companyName: rx }, { companyCode: rx }, { industry: rx }, { location: rx }];
  }

  const [items, total, activeCount, inactiveCount] = await Promise.all([
    Company.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Company.countDocuments(filter),
    Company.countDocuments({ status: COMPANY_STATUS.ACTIVE }),
    Company.countDocuments({ status: COMPANY_STATUS.INACTIVE }),
  ]);

  return {
    items,
    stats: {
      total: activeCount + inactiveCount,
      active: activeCount,
      inactive: inactiveCount,
    },
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function listActiveCompanyOptions() {
  return Company.find({ status: COMPANY_STATUS.ACTIVE })
    .select('_id companyCode companyName industry location')
    .sort({ companyName: 1 })
    .lean();
}

export async function getCompanyById(id) {
  const company = await Company.findById(id).lean();
  if (!company) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Company not found.');
  }
  return company;
}

export async function createCompany(payload) {
  const companyName = normalizeText(payload.companyName);
  const normalizedName = normalizeKey(companyName);
  const companyCode = normalizeText(payload.companyCode).toUpperCase();

  const existing = await Company.findOne({
    $or: [{ companyCode }, { normalizedName }],
  }).lean();

  if (existing) {
    if (existing.companyCode === companyCode) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `Company code "${companyCode}" is already registered to "${existing.companyName}".`
      );
    }
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Company "${existing.companyName}" already exists in the master list.`
    );
  }

  const company = await Company.create({
    ...payload,
    companyCode,
    companyName,
    normalizedName,
    source: 'MANUAL',
  });

  return company.toObject();
}

export async function updateCompany(id, payload) {
  const existing = await Company.findById(id);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Company not found.');
  }

  const checks = [];
  if (payload.companyCode !== undefined) {
    const nextCode = normalizeText(payload.companyCode).toUpperCase();
    checks.push({ companyCode: nextCode, _id: { $ne: existing._id } });
    existing.companyCode = nextCode;
  }

  if (payload.companyName !== undefined) {
    const nextName = normalizeText(payload.companyName);
    const nextNormalized = normalizeKey(nextName);
    checks.push({ normalizedName: nextNormalized, _id: { $ne: existing._id } });
    existing.companyName = nextName;
    existing.normalizedName = nextNormalized;
  }

  if (checks.length > 0) {
    const conflict = await Company.findOne({ $or: checks }).lean();
    if (conflict) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `Another company ("${conflict.companyName}" / ${conflict.companyCode}) already uses that code or name.`
      );
    }
  }

  const editableFields = ['website', 'industry', 'location', 'description', 'logo', 'status'];
  for (const field of editableFields) {
    if (payload[field] !== undefined) {
      existing[field] = payload[field];
    }
  }

  await existing.save();
  return existing.toObject();
}

export async function updateCompanyStatus(id, status) {
  const updated = await Company.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (!updated) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Company not found.');
  }

  return updated;
}
