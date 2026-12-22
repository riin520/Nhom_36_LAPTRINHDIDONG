'use strict';

const AppError = require('./AppError');

function validation(message) {
  return new AppError(400, 'VALIDATION', message);
}

function docBody(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validation('Dữ liệu yêu cầu phải là đối tượng JSON');
  }
  return value;
}

function docIdDuong(value, ten, chapNhanSo = false) {
  const id = typeof value === 'string' && value.length && !/\D/.test(value)
    ? Number(value)
    : chapNhanSo && typeof value === 'number' ? value : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw validation(ten + ' phải là số nguyên dương hợp lệ');
  }
  return id;
}

function docSoNguyen(value, ten) {
  const khop = typeof value === 'string' ? /^-?\d+$/.exec(value) : null;
  const so = khop?.[0] === value ? Number(value) : value;
  if (!Number.isSafeInteger(so)) throw validation(ten + ' phải là số nguyên');
  return so;
}

function docThuTu(value) {
  const so = docSoNguyen(value, 'thu_tu');
  if (so < -32768 || so > 32767) throw validation('thu_tu ngoài giới hạn');
  return so;
}

function docBool(value, ten) {
  if (typeof value !== 'boolean') throw validation(ten + ' phải là boolean');
  return value;
}

function docTen(value, ten, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || [...text].length > max || /[\0\uD800-\uDFFF]/u.test(text)) {
    throw validation(ten + ' không hợp lệ');
  }
  return text;
}

function docChuoiNullable(value, ten) {
  if (value === null) return value;
  if (typeof value !== 'string' || /[\0\uD800-\uDFFF]/u.test(value)) {
    throw validation(ten + ' phải là chuỗi hoặc null');
  }
  return value;
}

function docAnhUrl(value) {
  const url = docChuoiNullable(value, 'anh_url');
  if (url === null) return url;
  try {
    if (/^https?:\/\//i.test(url) && new URL(url).hostname) return url;
  } catch {
    // Quy về cùng mã lỗi cho URL không hợp lệ.
  }
  throw validation('anh_url phải là URL HTTP hoặc HTTPS');
}

module.exports = { validation, docBody, docIdDuong, docSoNguyen, docThuTu, docBool, docTen, docChuoiNullable, docAnhUrl };
