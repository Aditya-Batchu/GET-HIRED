import ExcelJS from 'exceljs';
import {
  BATCH_STATUS,
  COMPANY_STATUS,
  IMPORT_TYPES,
  OFFERING_STATUS,
  OPPORTUNITY_TYPES,
  ROW_RESOLUTION_STATUS,
  WORK_MODES,
} from '../../constants/domain.js';
import { HTTP_STATUS } from '../../constants/httpStatus.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  normalizeKey,
  normalizeText,
  parsePagination,
} from '../../utils/pagination.js';
import { Company } from '../companies/company.model.js';
import { generateUniqueCompanyCode } from '../companies/company.service.js';
import { JobOffering } from '../offerings/jobOffering.model.js';
import { EMPTY_PORTAL_PLACEHOLDER } from './template.service.js';
import { UploadBatch } from './uploadBatch.model.js';

function extractCellString(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return normalizeText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'object') {
    if (value.text !== undefined) return normalizeText(String(value.text));
    if (value.result !== undefined) return extractCellString(value.result);
    if (Array.isArray(value.richText)) {
      return normalizeText(value.richText.map((part) => part.text || '').join(''));
    }
    if (value.hyperlink) return normalizeText(String(value.hyperlink));
  }
  return normalizeText(String(value));
}

function parseDateValue(raw) {
  if (!raw) return { date: null, dateKey: '', valid: true };
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return { date: raw, dateKey: raw.toISOString().slice(0, 10), valid: true };
  }

  const str = extractCellString(raw);
  if (!str) return { date: null, dateKey: '', valid: true };

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return { date: null, dateKey: '', valid: false };
  }

  return { date: parsed, dateKey: parsed.toISOString().slice(0, 10), valid: true };
}

function parseNumberList(raw, { min = null, max = null } = {}) {
  const str = extractCellString(raw);
  if (!str) return { values: [], valid: true };

  const parts = str
    .split(/[,;|]/)
    .map((p) => p.trim())
    .filter(Boolean);

  const values = [];
  for (const part of parts) {
    const num = Number(part);
    if (!Number.isInteger(num) || (min !== null && num < min) || (max !== null && num > max)) {
      return { values: [], valid: false };
    }
    if (!values.includes(num)) values.push(num);
  }

  return { values, valid: true };
}

function parseStringList(raw) {
  const str = extractCellString(raw);
  if (!str) return [];
  return [...new Set(str.split(/[,;|]/).map((p) => p.trim().toUpperCase()).filter(Boolean))];
}

function isValidOptionalUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function normalizeListedCompanyInput(raw) {
  const cleaned = extractCellString(raw);
  if (!cleaned || cleaned === EMPTY_PORTAL_PLACEHOLDER) return '';
  return cleaned;
}

function matchExistingCompany(listedInput, companiesByCode, companiesByName) {
  const sepIndex = listedInput.indexOf(' - ');
  if (sepIndex > 0) {
    const codePart = listedInput.slice(0, sepIndex).trim().toUpperCase();
    if (companiesByCode.has(codePart)) {
      return companiesByCode.get(codePart);
    }
  }

  const upperCode = listedInput.toUpperCase();
  if (companiesByCode.has(upperCode)) {
    return companiesByCode.get(upperCode);
  }

  const normName = normalizeKey(listedInput);
  if (companiesByName.has(normName)) {
    return companiesByName.get(normName);
  }

  return null;
}

function buildOfferingDuplicateKey(companyKey, jobTitle, opportunityType, deadlineKey) {
  return [
    companyKey,
    normalizeKey(jobTitle),
    normalizeKey(opportunityType || 'Full-Time'),
    deadlineKey || 'NO_DEADLINE',
  ].join('::');
}

function isRowCompletelyBlank(rowValues) {
  return Object.values(rowValues).every((v) => extractCellString(v) === '');
}

function matchEnumValue(input, allowedList, defaultValue) {
  if (!input) return { value: defaultValue, valid: true };
  const found = allowedList.find((item) => normalizeKey(item) === normalizeKey(input));
  return found ? { value: found, valid: true } : { value: input, valid: false };
}

export async function previewCompanyImport({ buffer, fileName }) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Unable to read Excel file. Make sure it is a valid .xlsx workbook.'
    );
  }

  const sheet =
    workbook.getWorksheet('CompanyDataUpload') ||
    workbook.worksheets.find((ws) => !ws.name.startsWith('_') && ws.name !== 'Instructions');

  if (!sheet) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'No data worksheet found in the uploaded file. Please use the downloaded template.'
    );
  }

  const [companies, existingOfferings] = await Promise.all([
    Company.find({}).lean(),
    JobOffering.find({})
      .select('companyId normalizedTitle opportunityType deadline')
      .lean(),
  ]);

  const companiesByCode = new Map();
  const companiesByName = new Map();
  companies.forEach((company) => {
    companiesByCode.set(company.companyCode.toUpperCase(), company);
    companiesByName.set(company.normalizedName || normalizeKey(company.companyName), company);
  });

  const existingOfferingKeys = new Set(
    existingOfferings.map((o) =>
      buildOfferingDuplicateKey(
        String(o.companyId),
        o.normalizedTitle,
        o.opportunityType,
        o.deadline ? new Date(o.deadline).toISOString().slice(0, 10) : ''
      )
    )
  );
  const seenBatchOfferingKeys = new Set();
  const seenNewCompanies = new Set();

  const previewRows = [];
  const allErrors = [];
  let matchedExistingCount = 0;
  let newCompaniesDetectedCount = 0;
  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;

    const raw = {
      listedCompany: row.getCell(1).value,
      manualCompany: row.getCell(2).value,
      industry: row.getCell(3).value,
      website: row.getCell(4).value,
      jobTitle: row.getCell(5).value,
      opportunityType: row.getCell(6).value,
      workMode: row.getCell(7).value,
      location: row.getCell(8).value,
      CTC: row.getCell(9).value,
      stipend: row.getCell(10).value,
      applicationLink: row.getCell(11).value,
      deadline: row.getCell(12).value,
      academicYears: row.getCell(13).value,
      branches: row.getCell(14).value,
      minCGPA: row.getCell(15).value,
      maxActiveBacklogs: row.getCell(16).value,
      graduationYears: row.getCell(17).value,
      description: row.getCell(18).value,
    };

    if (isRowCompletelyBlank(raw)) return;

    const rowErrors = [];
    const listedCompanyInput = normalizeListedCompanyInput(raw.listedCompany);
    const manualCompanyInput = extractCellString(raw.manualCompany);

    let companySource = 'NONE';
    let resolvedCompany = null;
    let resolvedCompanyName = '';
    let resolvedCompanyCode = '';
    let isNewCompany = false;
    let warning = '';

    const pushRowError = (column, value, message) => {
      rowErrors.push(message);
      allErrors.push({ rowNumber, column, value: String(value || ''), message });
    };

    // Core two-column validation
    if (listedCompanyInput && manualCompanyInput) {
      pushRowError(
        'Listed / Unlisted Company',
        `${listedCompanyInput} | ${manualCompanyInput}`,
        'Fill either Listed Company (Column A) or Unlisted Company Name (Column B), not both.'
      );
    } else if (!listedCompanyInput && !manualCompanyInput) {
      pushRowError(
        'Listed / Unlisted Company',
        '',
        'Select a company in Column A or enter an unlisted company name manually in Column B.'
      );
    } else if (listedCompanyInput) {
      companySource = 'LISTED_PORTAL';
      resolvedCompany = matchExistingCompany(listedCompanyInput, companiesByCode, companiesByName);
      if (!resolvedCompany) {
        pushRowError(
          'Listed Company (Column A)',
          listedCompanyInput,
          'Company not found in portal master list. Select from dropdown or enter it in Column B.'
        );
      } else {
        resolvedCompanyName = resolvedCompany.companyName;
        resolvedCompanyCode = resolvedCompany.companyCode;
        if (resolvedCompany.status === COMPANY_STATUS.INACTIVE) {
          warning = 'Selected company is currently INACTIVE in the portal.';
        }
      }
    } else {
      companySource = 'MANUAL_UNLISTED';
      const normalizedManual = normalizeKey(manualCompanyInput);
      const existingByName = companiesByName.get(normalizedManual);
      if (existingByName) {
        resolvedCompany = existingByName;
        resolvedCompanyName = existingByName.companyName;
        resolvedCompanyCode = existingByName.companyCode;
        warning = 'Already exists in portal master list; row will link to existing company instead of duplicating.';
      } else {
        isNewCompany = true;
        resolvedCompanyName = manualCompanyInput;
      }
    }

    const industry = extractCellString(raw.industry);
    const website = extractCellString(raw.website);
    if (!isValidOptionalUrl(website)) {
      pushRowError('Company Website', website, 'Company Website must be a valid URL.');
    }

    const jobTitle = extractCellString(raw.jobTitle);
    if (!jobTitle) {
      pushRowError('Job Title / Role', '', 'Job Title / Role (Column E) is required.');
    }

    const oppTypeParsed = matchEnumValue(
      extractCellString(raw.opportunityType),
      OPPORTUNITY_TYPES,
      'Full-Time'
    );
    if (!oppTypeParsed.valid) {
      pushRowError(
        'Opportunity Type',
        oppTypeParsed.value,
        `Opportunity Type must be one of: ${OPPORTUNITY_TYPES.join(', ')}.`
      );
    }

    const workModeParsed = matchEnumValue(extractCellString(raw.workMode), WORK_MODES, 'On-Site');
    if (!workModeParsed.valid) {
      pushRowError(
        'Work Mode',
        workModeParsed.value,
        `Work Mode must be one of: ${WORK_MODES.join(', ')}.`
      );
    }

    const applicationLink = extractCellString(raw.applicationLink);
    if (!isValidOptionalUrl(applicationLink)) {
      pushRowError('Application Link', applicationLink, 'Application Link must be a valid URL.');
    }

    const deadlineParsed = parseDateValue(raw.deadline);
    if (!deadlineParsed.valid) {
      pushRowError(
        'Deadline',
        extractCellString(raw.deadline),
        'Deadline must be a valid date (YYYY-MM-DD).'
      );
    }

    const academicYearsParsed = parseNumberList(raw.academicYears, { min: 1, max: 6 });
    if (!academicYearsParsed.valid) {
      pushRowError(
        'Academic Years',
        extractCellString(raw.academicYears),
        'Academic Years must be comma-separated integers between 1 and 6 (e.g., 3,4).'
      );
    }

    const graduationYearsParsed = parseNumberList(raw.graduationYears, { min: 2020, max: 2040 });
    if (!graduationYearsParsed.valid) {
      pushRowError(
        'Graduation Years',
        extractCellString(raw.graduationYears),
        'Graduation Years must be comma-separated 4-digit years (e.g., 2027,2028).'
      );
    }

    const minCgpaStr = extractCellString(raw.minCGPA);
    let minCGPA = null;
    if (minCgpaStr) {
      const parsedNum = Number(minCgpaStr);
      if (Number.isNaN(parsedNum) || parsedNum < 0 || parsedNum > 10) {
        pushRowError('Min CGPA', minCgpaStr, 'Min CGPA must be a number between 0 and 10.');
      } else {
        minCGPA = parsedNum;
      }
    }

    const maxBacklogsStr = extractCellString(raw.maxActiveBacklogs);
    let maxActiveBacklogs = null;
    if (maxBacklogsStr) {
      const parsedInt = Number(maxBacklogsStr);
      if (!Number.isInteger(parsedInt) || parsedInt < 0) {
        pushRowError(
          'Max Active Backlogs',
          maxBacklogsStr,
          'Max Active Backlogs must be a non-negative integer.'
        );
      } else {
        maxActiveBacklogs = parsedInt;
      }
    }

    let resolutionStatus;
    if (rowErrors.length > 0) {
      resolutionStatus = ROW_RESOLUTION_STATUS.INVALID;
      invalidRows += 1;
    } else {
      const companyDedupKey = resolvedCompany
        ? String(resolvedCompany._id)
        : `NEW::${normalizeKey(resolvedCompanyName)}`;

      const offeringKey = buildOfferingDuplicateKey(
        companyDedupKey,
        jobTitle,
        oppTypeParsed.value,
        deadlineParsed.dateKey
      );

      if (existingOfferingKeys.has(offeringKey) || seenBatchOfferingKeys.has(offeringKey)) {
        resolutionStatus = ROW_RESOLUTION_STATUS.DUPLICATE_OFFERING;
        duplicateRows += 1;
        pushRowError(
          'Duplicate Check',
          `${resolvedCompanyName} - ${jobTitle}`,
          'Duplicate offering detected (same company, role, type, and deadline). Row will be skipped.'
        );
      } else {
        seenBatchOfferingKeys.add(offeringKey);
        validRows += 1;
        if (isNewCompany) {
          resolutionStatus = ROW_RESOLUTION_STATUS.NEW_COMPANY;
          seenNewCompanies.add(normalizeKey(resolvedCompanyName));
        } else {
          resolutionStatus = ROW_RESOLUTION_STATUS.MATCHED_EXISTING;
          matchedExistingCount += 1;
        }
      }
    }

    previewRows.push({
      rowNumber,
      listedCompanyInput,
      manualCompanyInput,
      companySource,
      resolvedCompanyId: resolvedCompany?._id || null,
      resolvedCompanyCode,
      resolvedCompanyName,
      resolutionStatus,
      validationErrors: rowErrors,
      payload: {
        industry,
        website,
        jobTitle,
        opportunityType: oppTypeParsed.value,
        workMode: workModeParsed.value,
        location: extractCellString(raw.location),
        CTC: extractCellString(raw.CTC),
        stipend: extractCellString(raw.stipend),
        applicationLink,
        deadline: deadlineParsed.date ? deadlineParsed.date.toISOString() : null,
        deadlineDisplay: deadlineParsed.dateKey,
        eligibility: {
          academicYears: academicYearsParsed.values,
          branches: parseStringList(raw.branches),
          minCGPA,
          maxActiveBacklogs,
          graduationYears: graduationYearsParsed.values,
        },
        description: extractCellString(raw.description),
        warning,
      },
    });
  });

  if (previewRows.length === 0) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'The uploaded spreadsheet contains no data rows below the header.'
    );
  }

  newCompaniesDetectedCount = seenNewCompanies.size;

  const batch = await UploadBatch.create({
    importType: IMPORT_TYPES.COMPANY_OFFERINGS,
    fileName,
    status: BATCH_STATUS.PREVIEWED,
    totalRows: previewRows.length,
    validRows,
    invalidRows,
    matchedExistingCount,
    newCompaniesDetectedCount,
    newCompaniesCreatedCount: 0,
    createdCount: 0,
    skippedCount: duplicateRows,
    rowErrors: allErrors,
    previewRows,
  });

  return formatBatchResponse(batch.toObject(), { includePreviewRows: true });
}

export async function confirmCompanyImport(batchId) {
  const batch = await UploadBatch.findById(batchId);
  if (!batch) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Import batch not found.');
  }

  if (batch.status !== BATCH_STATUS.PREVIEWED) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `This batch has already been processed (status: ${batch.status}).`
    );
  }

  const actionableRows = batch.previewRows.filter(
    (row) =>
      row.resolutionStatus === ROW_RESOLUTION_STATUS.MATCHED_EXISTING ||
      row.resolutionStatus === ROW_RESOLUTION_STATUS.NEW_COMPANY
  );

  if (actionableRows.length === 0) {
    batch.status = BATCH_STATUS.FAILED;
    batch.confirmedAt = new Date();
    await batch.save();
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'No valid rows available to import. Please fix the errors and upload again.'
    );
  }

  const newlyCreatedCompanies = new Map();
  const reservedCodes = new Set(
    (await Company.find({}).select('companyCode').lean()).map((c) => c.companyCode.toUpperCase())
  );

  let createdOfferingsCount = 0;
  let newCompaniesCreatedCount = 0;
  let skippedCount = batch.previewRows.filter(
    (row) => row.resolutionStatus === ROW_RESOLUTION_STATUS.DUPLICATE_OFFERING
  ).length;

  for (const row of actionableRows) {
    let companyId = row.resolvedCompanyId;

    if (row.resolutionStatus === ROW_RESOLUTION_STATUS.NEW_COMPANY) {
      const key = normalizeKey(row.resolvedCompanyName);
      if (newlyCreatedCompanies.has(key)) {
        companyId = newlyCreatedCompanies.get(key)._id;
      } else {
        // Re-check DB right before creating to guard against concurrent adds
        const existingInDb = await Company.findOne({ normalizedName: key }).lean();
        if (existingInDb) {
          companyId = existingInDb._id;
          newlyCreatedCompanies.set(key, existingInDb);
        } else {
          const companyCode = await generateUniqueCompanyCode(
            row.resolvedCompanyName,
            reservedCodes
          );
          const createdCompany = await Company.create({
            companyCode,
            companyName: row.resolvedCompanyName,
            normalizedName: key,
            industry: row.payload?.industry || '',
            website: row.payload?.website || '',
            location: row.payload?.location || '',
            status: COMPANY_STATUS.ACTIVE,
            source: 'EXCEL_IMPORT',
          });
          companyId = createdCompany._id;
          newlyCreatedCompanies.set(key, createdCompany);
          newCompaniesCreatedCount += 1;
        }
      }
    }

    const deadlineDate = row.payload?.deadline ? new Date(row.payload.deadline) : null;

    // Final duplicate guard before inserting offering
    const dupQuery = {
      companyId,
      normalizedTitle: normalizeKey(row.payload?.jobTitle || ''),
      opportunityType: row.payload?.opportunityType || 'Full-Time',
      deadline: deadlineDate,
    };

    const existingOffering = await JobOffering.exists(dupQuery);
    if (existingOffering) {
      skippedCount += 1;
      continue;
    }

    await JobOffering.create({
      companyId,
      jobTitle: row.payload?.jobTitle,
      description: row.payload?.description || '',
      opportunityType: row.payload?.opportunityType || 'Full-Time',
      workMode: row.payload?.workMode || 'On-Site',
      location: row.payload?.location || '',
      CTC: row.payload?.CTC || '',
      stipend: row.payload?.stipend || '',
      applicationLink: row.payload?.applicationLink || '',
      deadline: deadlineDate,
      eligibility: row.payload?.eligibility || {},
      status: OFFERING_STATUS.DRAFT,
      uploadBatchId: batch._id,
      companySourceColumn:
        row.companySource === 'LISTED_PORTAL' ? 'LISTED_PORTAL' : 'MANUAL_UNLISTED',
    });

    createdOfferingsCount += 1;
  }

  batch.createdCount = createdOfferingsCount;
  batch.newCompaniesCreatedCount = newCompaniesCreatedCount;
  batch.skippedCount = skippedCount;
  batch.confirmedAt = new Date();
  batch.status =
    batch.invalidRows > 0 || skippedCount > 0 ? BATCH_STATUS.PARTIAL : BATCH_STATUS.CONFIRMED;

  await batch.save();

  return formatBatchResponse(batch.toObject(), { includePreviewRows: true });
}

export async function listImportBatches(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const [items, total] = await Promise.all([
    UploadBatch.find({})
      .select('-previewRows -rowErrors')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    UploadBatch.countDocuments({}),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getImportBatchById(batchId) {
  const batch = await UploadBatch.findById(batchId).lean();
  if (!batch) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Import batch not found.');
  }
  return formatBatchResponse(batch, { includePreviewRows: true });
}

export async function getImportBatchErrors(batchId) {
  const batch = await UploadBatch.findById(batchId)
    .select('fileName status totalRows invalidRows skippedCount rowErrors createdAt')
    .lean();

  if (!batch) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Import batch not found.');
  }

  return {
    _id: batch._id,
    fileName: batch.fileName,
    status: batch.status,
    totalRows: batch.totalRows,
    invalidRows: batch.invalidRows,
    skippedCount: batch.skippedCount,
    errors: batch.rowErrors || [],
    createdAt: batch.createdAt,
  };
}

function formatBatchResponse(batch, { includePreviewRows = false } = {}) {
  const base = {
    _id: batch._id,
    importType: batch.importType,
    fileName: batch.fileName,
    status: batch.status,
    totalRows: batch.totalRows,
    validRows: batch.validRows,
    invalidRows: batch.invalidRows,
    matchedExistingCount: batch.matchedExistingCount,
    newCompaniesDetectedCount: batch.newCompaniesDetectedCount,
    newCompaniesCreatedCount: batch.newCompaniesCreatedCount,
    createdCount: batch.createdCount,
    skippedCount: batch.skippedCount,
    errorCount: Array.isArray(batch.rowErrors) ? batch.rowErrors.length : 0,
    confirmedAt: batch.confirmedAt,
    createdAt: batch.createdAt,
    updatedAt: batch.updatedAt,
  };

  if (includePreviewRows) {
    base.previewRows = (batch.previewRows || []).map((row) => ({
      ...row,
      errors: row.validationErrors || row.errors || [],
    }));
    base.errors = batch.rowErrors || [];
  }

  return base;
}
