import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiError } from '../utils/ApiError.js';

export function validateRequest({ body, params, query } = {}) {
  return (req, _res, next) => {
    const errors = [];

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'body'));
      } else {
        req.body = result.data;
      }
    }

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'params'));
      } else {
        req.validatedParams = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'query'));
      } else {
        req.validatedQuery = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(HTTP_STATUS.BAD_REQUEST, 'Validation failed', errors));
    }

    return next();
  };
}

function formatIssues(issues = [], source) {
  return issues.map((issue) => ({
    source,
    field: issue.path.join('.'),
    message: issue.message,
  }));
}
