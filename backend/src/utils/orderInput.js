const AppError = require('./AppError');
const { json } = require('express');

const parseJson = json();
const LOI_PARSER = {
  'entity.parse.failed': 400,
  'request.aborted': 400,
  'request.size.invalid': 400,
  'entity.too.large': 413,
  'charset.unsupported': 415,
  'encoding.unsupported': 415,
};

function docJsonDatMon(req, res, next) {
  parseJson(req, res, (err) => {
    if (!err) return next();
    const status = LOI_PARSER[err.type];
    return next(status
      ? new AppError(status, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ')
      : new AppError(500, 'INTERNAL', 'Lỗi hệ thống'));
  });
}

function loiValidation(message) {
  return new AppError(400, 'VALIDATION', message);
}

function laObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function laId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function docGhiChu(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.includes('\u0000')) throw loiValidation('ghi_chu không hợp lệ');
  const ghiChu = value.trim();
  if ([...ghiChu].length > 255) throw loiValidation('ghi_chu không được quá 255 ký tự');
  return ghiChu || null;
}

function docLuaChon(value, code) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every(laId) || new Set(value).size !== value.length) {
    throw new AppError(400, code, 'ID lựa chọn không hợp lệ hoặc bị trùng');
  }
  return value;
}

function docTopping(item) {
  const code = 'TOPPING_KHONG_HOP_LE';
  if (!Object.hasOwn(item, 'topping')) return { topping_id: docLuaChon(item.topping_id, code) };
  const loi = () => new AppError(400, code, 'Topping phải có ID duy nhất và số lượng nguyên từ 1 đến 5');
  if (Object.hasOwn(item, 'topping_id') || !Array.isArray(item.topping)) throw loi();
  const ids = new Set();
  const topping = item.topping.map(entry => {
    if (!laObject(entry) || !laId(entry.id) || ids.has(entry.id) ||
        !Number.isInteger(entry.so_luong) || entry.so_luong < 1 || entry.so_luong > 5) throw loi();
    ids.add(entry.id);
    return { id: entry.id, so_luong: entry.so_luong };
  });
  return { topping };
}

function cacTopping(item) {
  return item.topping ?? item.topping_id.map(id => ({ id, so_luong: 1 }));
}

function docBaoGiaDuKien(value) {
  if (value === undefined) return null;
  const tien = ['tong_tien_hang', 'tien_giam', 'thanh_tien'];
  if (!laObject(value) || !tien.every(key => Number.isSafeInteger(value[key]) && value[key] >= 0) ||
      value.thanh_tien !== value.tong_tien_hang - value.tien_giam) {
    throw loiValidation('Báo giá dự kiến phải gồm số tiền hàng, tiền giảm và thành tiền hợp lệ');
  }
  return value;
}

function docCacDong(items) {
  if (!Array.isArray(items) || items.length === 0) throw loiValidation('Đơn hàng phải có ít nhất một món');
  return items.map((item) => {
    if (!laObject(item)) throw loiValidation('Dòng món phải là đối tượng JSON');
    if (!laId(item.mon_id)) throw loiValidation('mon_id không hợp lệ');
    if (!Number.isSafeInteger(item.so_luong) || item.so_luong < 1 || item.so_luong > 99) {
      throw new AppError(400, 'SO_LUONG_KHONG_HOP_LE', 'Số lượng phải là số nguyên từ 1 đến 99');
    }
    return {
      mon_id: item.mon_id,
      so_luong: item.so_luong,
      tuy_chon_id: docLuaChon(item.tuy_chon_id, 'TUY_CHON_KHONG_HOP_LE'),
      ...docTopping(item),
      ghi_chu: docGhiChu(item.ghi_chu),
    };
  });
}

function docGioHang(body) {
  if (!laObject(body)) throw loiValidation('Dữ liệu yêu cầu phải là đối tượng JSON');
  if (!laId(body.ban_id)) throw loiValidation('ban_id không hợp lệ');
  if (Object.hasOwn(body, 'mon') && Object.hasOwn(body, 'items')) {
    throw loiValidation('Chỉ được gửi một trong hai trường mon và items');
  }
  return {
    banId: body.ban_id,
    dsMon: docCacDong(Object.hasOwn(body, 'mon') ? body.mon : body.items),
  };
}

function docMaGiamGia(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.includes('\u0000')) throw loiValidation('Mã giảm giá không hợp lệ');
  return value.trim() || null;
}

module.exports = { laId, docGhiChu, docCacDong, docGioHang, docMaGiamGia, docJsonDatMon, cacTopping, docBaoGiaDuKien };
