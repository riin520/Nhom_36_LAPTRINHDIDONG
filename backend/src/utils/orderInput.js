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
      ? new AppError(status, 'VALIDATION', 'Body khong hop le')
      : new AppError(500, 'INTERNAL', 'Loi he thong'));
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
  if (typeof value !== 'string' || value.includes('\u0000')) throw loiValidation('ghi_chu khong hop le');
  const ghiChu = value.trim();
  if ([...ghiChu].length > 255) throw loiValidation('ghi_chu khong duoc qua 255 ky tu');
  return ghiChu || null;
}

function docLuaChon(value, code) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every(laId) || new Set(value).size !== value.length) {
    throw new AppError(400, code, 'ID lua chon khong hop le hoac bi trung');
  }
  return value;
}

function docCacDong(items) {
  if (!Array.isArray(items) || items.length === 0) throw loiValidation('Don hang phai co it nhat 1 mon');
  return items.map((item) => {
    if (!laObject(item)) throw loiValidation('Dong mon phai la JSON object');
    if (!laId(item.mon_id)) throw loiValidation('mon_id khong hop le');
    if (!Number.isSafeInteger(item.so_luong) || item.so_luong < 1 || item.so_luong > 99) {
      throw new AppError(400, 'SO_LUONG_KHONG_HOP_LE', 'So luong phai la so nguyen 1..99');
    }
    return {
      mon_id: item.mon_id,
      so_luong: item.so_luong,
      tuy_chon_id: docLuaChon(item.tuy_chon_id, 'TUY_CHON_KHONG_HOP_LE'),
      topping_id: docLuaChon(item.topping_id, 'TOPPING_KHONG_HOP_LE'),
      ghi_chu: docGhiChu(item.ghi_chu),
    };
  });
}

function docGioHang(body) {
  if (!laObject(body)) throw loiValidation('Body phai la JSON object');
  if (!laId(body.ban_id)) throw loiValidation('ban_id khong hop le');
  if (Object.hasOwn(body, 'mon') && Object.hasOwn(body, 'items')) {
    throw loiValidation('Chi duoc gui mon hoac items');
  }
  return {
    banId: body.ban_id,
    dsMon: docCacDong(Object.hasOwn(body, 'mon') ? body.mon : body.items),
  };
}

function docMaGiamGia(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.includes('\u0000')) throw loiValidation('Ma giam gia khong hop le');
  return value.trim() || null;
}

module.exports = { laId, docGhiChu, docCacDong, docGioHang, docMaGiamGia, docJsonDatMon };
