import { Router } from 'express';
import { OFFERING_STATUS } from '../../constants/domain.js';
import { HTTP_STATUS } from '../../constants/httpStatus.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../../utils/pagination.js';
import { JobOffering } from './jobOffering.model.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 50, maxLimit: 200 });
    const filter = {};

    if (req.query.status && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }

    if (req.query.companyId && /^[a-fA-F0-9]{24}$/.test(req.query.companyId)) {
      filter.companyId = req.query.companyId;
    }

    if (req.query.search) {
      const rx = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = [{ jobTitle: rx }, { location: rx }, { opportunityType: rx }];
    }

    const [items, total] = await Promise.all([
      JobOffering.find(filter)
        .populate('companyId', 'companyCode companyName industry location status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      JobOffering.countDocuments(filter),
    ]);

    return ApiResponse.send(res, {
      message: 'Job offerings retrieved successfully',
      data: items,
      meta: buildPaginationMeta({ page, limit, total }),
    });
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid offering ID.');
    }

    if (!Object.values(OFFERING_STATUS).includes(status)) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid offering status.');
    }

    const updated = await JobOffering.findByIdAndUpdate(
      id,
      { $set: { status } },
      { returnDocument: 'after', runValidators: true }
    )
      .populate('companyId', 'companyCode companyName status')
      .lean();

    if (!updated) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job offering not found.');
    }

    return ApiResponse.send(res, {
      message: `Offering status updated to ${updated.status}`,
      data: updated,
    });
  })
);

export default router;
