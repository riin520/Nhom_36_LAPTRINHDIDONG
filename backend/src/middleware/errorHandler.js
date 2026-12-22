const AppError = require('../utils/AppError');

// Ma loi PostgreSQL -> HTTP status + ma loi API.
const LOI_POSTGRES = {
  '23505': { status: 409, code: 'DU_LIEU_DA_TON_TAI', message: 'Dữ liệu đã tồn tại' },
  '23503': { status: 409, code: 'DU_LIEU_DANG_DUOC_SU_DUNG', message: 'Dữ liệu đang được tham chiếu' },
  '23514': { status: 400, code: 'VALIDATION', message: 'Dữ liệu vi phạm ràng buộc' },
  '22P02': { status: 400, code: 'VALIDATION', message: 'Dữ liệu sai định dạng' },
};

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let code = err.code;
  let message = err.message;

  const loiPg = LOI_POSTGRES[err.code];
  if (loiPg) {
    status = loiPg.status;
    code = loiPg.code;
    message = loiPg.message;
  } else if (!err.laAppError) {
    // Loi ngoai du kien: khong lo stack/chi tiet ra client.
    status = 500;
    code = 'INTERNAL';
    message = 'Lỗi hệ thống';
    console.error('[N36][error]', err.stack || err);
  }

  if (!code) code = status === 500 ? 'INTERNAL' : 'VALIDATION';
  if (!message) message = code;

  const payload = { error: { code, message } };
  if (Array.isArray(err.ma_don)) payload.ma_don = err.ma_don;
  res.status(status).json(payload);
}

module.exports = { errorHandler };
