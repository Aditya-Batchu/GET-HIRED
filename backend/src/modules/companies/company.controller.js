import { HTTP_STATUS } from '../../constants/httpStatus.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as companyService from './company.service.js';

export const getCompanies = asyncHandler(async (req, res) => {
  const result = await companyService.listCompanies(req.validatedQuery || req.query);
  return ApiResponse.send(res, {
    message: 'Companies retrieved successfully',
    data: { items: result.items, stats: result.stats },
    meta: result.meta,
  });
});

export const getCompanyOptions = asyncHandler(async (_req, res) => {
  const items = await companyService.listActiveCompanyOptions();
  return ApiResponse.send(res, {
    message: 'Active company options retrieved successfully',
    data: items,
  });
});

export const getCompany = asyncHandler(async (req, res) => {
  const item = await companyService.getCompanyById(req.validatedParams?.id || req.params.id);
  return ApiResponse.send(res, {
    message: 'Company retrieved successfully',
    data: item,
  });
});

export const createCompany = asyncHandler(async (req, res) => {
  const item = await companyService.createCompany(req.body);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Company created successfully',
    data: item,
  });
});

export const updateCompany = asyncHandler(async (req, res) => {
  const item = await companyService.updateCompany(
    req.validatedParams?.id || req.params.id,
    req.body
  );
  return ApiResponse.send(res, {
    message: 'Company updated successfully',
    data: item,
  });
});

export const changeCompanyStatus = asyncHandler(async (req, res) => {
  const item = await companyService.updateCompanyStatus(
    req.validatedParams?.id || req.params.id,
    req.body.status
  );
  return ApiResponse.send(res, {
    message: `Company marked as ${item.status}`,
    data: item,
  });
});
