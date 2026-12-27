import { HTTP_STATUS } from '../../constants/httpStatus.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as companyImportService from './companyImport.service.js';
import { generateCompanyUploadTemplate } from './template.service.js';

export const downloadCompaniesTemplate = asyncHandler(async (_req, res) => {
  const buffer = await generateCompanyUploadTemplate();
  const timestamp = new Date().toISOString().slice(0, 10);
  const fileName = `RGUKT_Company_Data_Template_${timestamp}.xlsx`;

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Content-Length', buffer.length);

  return res.status(HTTP_STATUS.OK).send(buffer);
});

export const previewImport = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Please attach an .xlsx file under field "file".');
  }

  const batch = await companyImportService.previewCompanyImport({
    buffer: req.file.buffer,
    fileName: req.file.originalname,
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Excel file validated. Review the preview before confirming import.',
    data: batch,
  });
});

export const confirmImport = asyncHandler(async (req, res) => {
  const batch = await companyImportService.confirmCompanyImport(req.params.batchId);
  return ApiResponse.send(res, {
    message: 'Import confirmed successfully.',
    data: batch,
  });
});

export const getImportHistory = asyncHandler(async (req, res) => {
  const result = await companyImportService.listImportBatches(req.query);
  return ApiResponse.send(res, {
    message: 'Import history retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

export const getImportBatch = asyncHandler(async (req, res) => {
  const batch = await companyImportService.getImportBatchById(req.params.batchId);
  return ApiResponse.send(res, {
    message: 'Import batch retrieved successfully',
    data: batch,
  });
});

export const getImportErrors = asyncHandler(async (req, res) => {
  const data = await companyImportService.getImportBatchErrors(req.params.batchId);
  return ApiResponse.send(res, {
    message: 'Import batch errors retrieved successfully',
    data,
  });
});
