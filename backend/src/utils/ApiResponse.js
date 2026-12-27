import { HTTP_STATUS } from '../constants/httpStatus.js';

export class ApiResponse {
  static send(res, { statusCode = HTTP_STATUS.OK, message = 'Success', data = null, meta = null }) {
    const payload = {
      success: statusCode >= 200 && statusCode < 300,
      message,
      data,
    };

    if (meta !== null) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  }
}
