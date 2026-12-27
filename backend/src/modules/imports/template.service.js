import ExcelJS from 'exceljs';
import { OPPORTUNITY_TYPES, WORK_MODES } from '../../constants/domain.js';
import { listActiveCompanyOptions } from '../companies/company.service.js';

export const TEMPLATE_COLUMNS = Object.freeze([
  { key: 'listedCompany', header: 'Listed Company (Select from Portal)', width: 34, headerColor: 'FF0F766E' },
  { key: 'manualCompany', header: 'Unlisted Company Name (Manual Entry)', width: 34, headerColor: 'FFB45309' },
  { key: 'industry', header: 'Company Industry', width: 20 },
  { key: 'website', header: 'Company Website', width: 26 },
  { key: 'jobTitle', header: 'Job Title / Role *', width: 28 },
  { key: 'opportunityType', header: 'Opportunity Type', width: 18 },
  { key: 'workMode', header: 'Work Mode', width: 14 },
  { key: 'location', header: 'Job Location', width: 20 },
  { key: 'CTC', header: 'CTC', width: 14 },
  { key: 'stipend', header: 'Stipend', width: 14 },
  { key: 'applicationLink', header: 'Application Link', width: 30 },
  { key: 'deadline', header: 'Deadline (YYYY-MM-DD)', width: 20 },
  { key: 'academicYears', header: 'Academic Years (e.g. 3,4)', width: 22 },
  { key: 'branches', header: 'Branches (e.g. CSE,ECE)', width: 22 },
  { key: 'minCGPA', header: 'Min CGPA', width: 12 },
  { key: 'maxActiveBacklogs', header: 'Max Active Backlogs', width: 20 },
  { key: 'graduationYears', header: 'Graduation Years (e.g. 2027,2028)', width: 28 },
  { key: 'description', header: 'Description / Notes', width: 34 },
]);

export const EMPTY_PORTAL_PLACEHOLDER = '(No portal companies yet — use Column B)';

const DEFAULT_VALIDATION_ROWS = 200;

export async function generateCompanyUploadTemplate() {
  const companies = await listActiveCompanyOptions();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RGUKT Job Application Tracker';
  workbook.created = new Date();

  const dataSheet = workbook.addWorksheet('CompanyDataUpload', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  dataSheet.columns = TEMPLATE_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  const headerRow = dataSheet.getRow(1);
  headerRow.height = 30;

  TEMPLATE_COLUMNS.forEach((col, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: col.headerColor || 'FF1E293B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  headerRow.getCell(1).note =
    'Use this dropdown if the company is already listed in the portal. Leave Column B empty when selecting here.';
  headerRow.getCell(2).note =
    'Type the company name manually ONLY if it is not listed in Column A. Leave Column A empty when typing here.';
  headerRow.getCell(5).note = 'Required. Specify the job or internship role title.';

  // Hidden reference sheet powering Column A's dropdown
  const refSheet = workbook.addWorksheet('_PortalCompanies', {
    state: 'hidden',
  });
  refSheet.columns = [
    { header: 'DisplayLabel', key: 'label', width: 45 },
    { header: 'CompanyCode', key: 'code', width: 20 },
    { header: 'CompanyName', key: 'name', width: 35 },
  ];

  if (companies.length > 0) {
    companies.forEach((company) => {
      refSheet.addRow({
        label: `${company.companyCode} - ${company.companyName}`,
        code: company.companyCode,
        name: company.companyName,
      });
    });
  } else {
    refSheet.addRow({
      label: EMPTY_PORTAL_PLACEHOLDER,
      code: '',
      name: '',
    });
  }

  const refLastRow = Math.max(2, companies.length + 1);
  const opportunityListFormula = `"${OPPORTUNITY_TYPES.join(',')}"`;
  const workModeListFormula = `"${WORK_MODES.join(',')}"`;

  for (let rowIdx = 2; rowIdx <= DEFAULT_VALIDATION_ROWS + 1; rowIdx += 1) {
    dataSheet.getCell(`A${rowIdx}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`_PortalCompanies!$A$2:$A$${refLastRow}`],
      showErrorMessage: true,
      errorStyle: 'warning',
      errorTitle: 'Portal Company Selection',
      error: 'Pick a listed company from the dropdown, or leave blank and enter an unlisted name in Column B.',
    };

    dataSheet.getCell(`F${rowIdx}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [opportunityListFormula],
      showErrorMessage: true,
      errorTitle: 'Invalid Opportunity Type',
      error: `Choose one of: ${OPPORTUNITY_TYPES.join(', ')}`,
    };

    dataSheet.getCell(`G${rowIdx}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [workModeListFormula],
      showErrorMessage: true,
      errorTitle: 'Invalid Work Mode',
      error: `Choose one of: ${WORK_MODES.join(', ')}`,
    };

    dataSheet.getCell(`L${rowIdx}`).numFmt = 'yyyy-mm-dd';
  }

  // Instructions sheet
  const guideSheet = workbook.addWorksheet('Instructions');
  guideSheet.columns = [
    { header: 'Topic', key: 'topic', width: 28 },
    { header: 'Details', key: 'details', width: 88 },
  ];

  const guideHeader = guideSheet.getRow(1);
  guideHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  guideHeader.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F172A' },
  };

  const instructions = [
    {
      topic: 'Column A — Listed Company',
      details:
        'Select a company already registered in the RGUKT portal from the dropdown list. Do NOT also fill Column B on the same row.',
    },
    {
      topic: 'Column B — Unlisted Company',
      details:
        'If the company is NOT in the Column A dropdown, leave Column A empty and type the full company name manually in Column B. On confirmation, it will be added to the company master list.',
    },
    {
      topic: 'Both Columns Filled / Empty',
      details:
        'Rows with both Column A and Column B filled (or both empty) are flagged as INVALID in the preview screen before anything is saved.',
    },
    {
      topic: 'No Silent Overwrites',
      details:
        'Existing companies and duplicate job offerings (same company, role, type, and deadline) are never silently overwritten during import.',
    },
    {
      topic: 'Multi-value Fields',
      details:
        'Separate values with commas — e.g. Academic Years: 3,4 | Branches: CSE,ECE | Graduation Years: 2027,2028.',
    },
    {
      topic: 'Currently Listed Companies',
      details:
        companies.length > 0
          ? `${companies.length} active company record(s) loaded into the Column A dropdown at download time.`
          : 'No active companies are listed yet. Add companies in the portal first or enter names manually in Column B.',
    },
  ];

  instructions.forEach((row) => guideSheet.addRow(row));
  guideSheet.eachRow((row) => {
    row.alignment = { vertical: 'top', wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
