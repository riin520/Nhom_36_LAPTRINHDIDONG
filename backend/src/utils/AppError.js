/**
 * Loi nghiep vu co HTTP status + ma loi theo hop dong API.
 * Vi du: new AppError(409, 'CHUA_MO_CA', 'Chi nhanh chua mo ca')
 */
class AppError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.laAppError = true;
    Error.captureStackTrace?.(this, AppError);
  }
}

module.exports = AppError;
