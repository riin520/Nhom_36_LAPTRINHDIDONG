const test = require('node:test');
const assert = require('node:assert/strict');

const {
  lapKeHoachChuyenTrangThai,
  diemTuDon,
} = require('../src/services/orderState');

const ql1 = { id: 2, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 };
const ql2 = { id: 3, vai_tro: 'QUAN_LY', chi_nhanh_id: 2 };
const chu = { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const khach1 = { id: 5, vai_tro: 'KHACH', chi_nhanh_id: null };
const khach2 = { id: 6, vai_tro: 'KHACH', chi_nhanh_id: null };

function donGoc(ghiDe = {}) {
  return {
    id: 100,
    khach_id: 5,
    chi_nhanh_id: 1,
    trang_thai: 'CHO_PHA',
    thanh_tien: 47000,
    ...ghiDe,
  };
}

function batLoi(status, code, fn) {
  assert.throws(fn, (err) => {
    assert.equal(err.status, status, `status cua ${code}`);
    assert.equal(err.code, code);
    return true;
  });
}

test('QL cung chi nhanh: CHO_PHA -> DANG_PHA hop le', () => {
  const kq = lapKeHoachChuyenTrangThai(donGoc(), ql1, 'DANG_PHA');
  assert.equal(kq.trangThaiMoi, 'DANG_PHA');
  assert.equal(kq.lyDoHuy, null);
  assert.equal(kq.diem, 0);
});

test('QL cung chi nhanh: DANG_PHA -> HOAN_TAT hop le', () => {
  const kq = lapKeHoachChuyenTrangThai(
    donGoc({ trang_thai: 'DANG_PHA' }),
    ql1,
    'HOAN_TAT'
  );
  assert.equal(kq.trangThaiMoi, 'HOAN_TAT');
  assert.equal(kq.diem, 4);
});

test('nhay coc CHO_PHA -> HOAN_TAT: 400 TRANSITION_KHONG_HOP_LE', () => {
  batLoi(400, 'TRANSITION_KHONG_HOP_LE', () =>
    lapKeHoachChuyenTrangThai(donGoc(), ql1, 'HOAN_TAT')
  );
});

test('DANG_PHA -> DANG_PHA: 400 TRANSITION_KHONG_HOP_LE', () => {
  batLoi(400, 'TRANSITION_KHONG_HOP_LE', () =>
    lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'DANG_PHA' }), ql1, 'DANG_PHA')
  );
});

test('don da HOAN_TAT: 409 DON_DA_KET_THUC', () => {
  batLoi(409, 'DON_DA_KET_THUC', () =>
    lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'HOAN_TAT' }), ql1, 'HUY', 'x')
  );
});

test('don da HUY: 409 DON_DA_KET_THUC', () => {
  batLoi(409, 'DON_DA_KET_THUC', () =>
    lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'HUY' }), ql1, 'DANG_PHA')
  );
});

test('QUAN_LY chi nhanh khac: 403 FORBIDDEN', () => {
  batLoi(403, 'FORBIDDEN', () =>
    lapKeHoachChuyenTrangThai(donGoc(), ql2, 'DANG_PHA')
  );
});

test('CHU_CHUOI thao tac moi chi nhanh', () => {
  const kq = lapKeHoachChuyenTrangThai(donGoc(), chu, 'DANG_PHA');
  assert.equal(kq.trangThaiMoi, 'DANG_PHA');
});

test('KHACH huy don cua minh khi CHO_PHA: hop le', () => {
  const kq = lapKeHoachChuyenTrangThai(donGoc(), khach1, 'HUY', '  Doi y  ');
  assert.equal(kq.trangThaiMoi, 'HUY');
  assert.equal(kq.lyDoHuy, 'Doi y');
  assert.equal(kq.diem, 0);
});

test('KHACH huy don cua minh khi DANG_PHA: 403 FORBIDDEN', () => {
  batLoi(403, 'FORBIDDEN', () =>
    lapKeHoachChuyenTrangThai(
      donGoc({ trang_thai: 'DANG_PHA' }),
      khach1,
      'HUY',
      'Doi y'
    )
  );
});

test('KHACH huy don cua nguoi khac: 403 FORBIDDEN', () => {
  batLoi(403, 'FORBIDDEN', () =>
    lapKeHoachChuyenTrangThai(donGoc(), khach2, 'HUY', 'Doi y')
  );
});

test('KHACH tu chuyen sang DANG_PHA: 403 FORBIDDEN', () => {
  batLoi(403, 'FORBIDDEN', () =>
    lapKeHoachChuyenTrangThai(donGoc(), khach1, 'DANG_PHA')
  );
});

test('KHACH huy don da HOAN_TAT: 409 DON_DA_KET_THUC', () => {
  batLoi(409, 'DON_DA_KET_THUC', () =>
    lapKeHoachChuyenTrangThai(
      donGoc({ trang_thai: 'HOAN_TAT' }),
      khach1,
      'HUY',
      'Doi y'
    )
  );
});

test('HUY thieu ly do: 400 VALIDATION', () => {
  batLoi(400, 'VALIDATION', () =>
    lapKeHoachChuyenTrangThai(donGoc(), ql1, 'HUY')
  );
  batLoi(400, 'VALIDATION', () =>
    lapKeHoachChuyenTrangThai(donGoc(), ql1, 'HUY', '   ')
  );
});

test('diem = floor(thanh_tien/10000): 47.000 -> 4, 105.000 -> 10', () => {
  assert.equal(diemTuDon(donGoc({ thanh_tien: 47000 })), 4);
  assert.equal(diemTuDon(donGoc({ thanh_tien: 105000 })), 10);
  assert.equal(diemTuDon(donGoc({ thanh_tien: 9999 })), 0);
});

test('don khach vang lai khong cong diem', () => {
  const don = donGoc({ khach_id: null, thanh_tien: 47000 });
  assert.equal(diemTuDon(don), 0);
  const kq = lapKeHoachChuyenTrangThai(
    { ...don, trang_thai: 'DANG_PHA' },
    ql1,
    'HOAN_TAT'
  );
  assert.equal(kq.diem, 0);
});

test('vai tro la: 403 FORBIDDEN', () => {
  batLoi(403, 'FORBIDDEN', () =>
    lapKeHoachChuyenTrangThai(donGoc(), { id: 9, vai_tro: 'LA' }, 'DANG_PHA')
  );
});

const pv1 = { id: 7, vai_tro: 'PHUC_VU', chi_nhanh_id: 1 };
const pc1 = { id: 8, vai_tro: 'PHA_CHE', chi_nhanh_id: 1 };
const pc2 = { id: 10, vai_tro: 'PHA_CHE', chi_nhanh_id: 2 };

test('PHA_CHE cung chi nhanh: nhan pha (DANG_PHA) va pha xong (HOAN_TAT)', () => {
  assert.equal(lapKeHoachChuyenTrangThai(donGoc(), pc1, 'DANG_PHA').trangThaiMoi, 'DANG_PHA');
  const kq = lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'DANG_PHA' }), pc1, 'HOAN_TAT');
  assert.equal(kq.trangThaiMoi, 'HOAN_TAT');
  assert.equal(kq.diem, 4);
});

test('PHA_CHE khong duoc huy don (403)', () => {
  batLoi(403, 'FORBIDDEN', () => lapKeHoachChuyenTrangThai(donGoc(), pc1, 'HUY', 'het nguyen lieu'));
});

test('PHA_CHE chi nhanh khac -> 403', () => {
  batLoi(403, 'FORBIDDEN', () => lapKeHoachChuyenTrangThai(donGoc(), pc2, 'DANG_PHA'));
});

test('PHUC_VU: giao mon (DANG_PHA -> HOAN_TAT) va huy co ly do', () => {
  assert.equal(
    lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'DANG_PHA' }), pv1, 'HOAN_TAT').trangThaiMoi,
    'HOAN_TAT'
  );
  const huy = lapKeHoachChuyenTrangThai(donGoc(), pv1, 'HUY', 'khach doi y');
  assert.equal(huy.trangThaiMoi, 'HUY');
  assert.equal(huy.lyDoHuy, 'khach doi y');
});

test('PHUC_VU khong duoc nhan pha (CHO_PHA -> DANG_PHA) -> 403', () => {
  batLoi(403, 'FORBIDDEN', () => lapKeHoachChuyenTrangThai(donGoc(), pv1, 'DANG_PHA'));
});

test('PHUC_VU huy ma thieu ly do -> 400; don da ket thuc -> 409', () => {
  batLoi(400, 'VALIDATION', () => lapKeHoachChuyenTrangThai(donGoc(), pv1, 'HUY', ''));
  batLoi(409, 'DON_DA_KET_THUC', () => lapKeHoachChuyenTrangThai(donGoc({ trang_thai: 'HOAN_TAT' }), pv1, 'HUY', 'x'));
});

test('PHA_CHE: nhay coc CHO_PHA -> HOAN_TAT bi tu choi (400)', () => {
  batLoi(400, 'TRANSITION_KHONG_HOP_LE', () => lapKeHoachChuyenTrangThai(donGoc(), pc1, 'HOAN_TAT'));
});
