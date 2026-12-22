const { pool, truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');
const { docNhanVienKhiGhi } = require('../services/catalogAuthorization');
const {
  validation, docBody, docIdDuong, docSoNguyen, docThuTu, docBool, docTen, docChuoiNullable, docAnhUrl,
} = require('../utils/catalogInput');

const GIA_MAX = 10000000;
const PHU_THU_MAX = 1000000;

function docGia(value, ten, max) {
  const so = docSoNguyen(value, ten);
  if (so < 0 || so > max) {
    throw new AppError(400, 'GIA_KHONG_HOP_LE', ten + ' phải trong khoảng 0..' + max);
  }
  return so;
}

function khongTimThay(message) {
  return new AppError(404, 'NOT_FOUND', message);
}

function banGhi(result, message) {
  if (!result.rows[0]) throw khongTimThay(message);
  return result.rows[0];
}

function truong(body, key, parse, macDinh) {
  return Object.hasOwn(body, key) ? parse(body[key], key) : macDinh;
}

function taNhomMon(a) {
  return { id: a.id, ten: a.ten, thu_tu: Number(a.thu_tu), dang_hien: a.dang_hien };
}

function taNhomTC(a) {
  return { id: a.id, ten: a.ten, bat_buoc: a.bat_buoc, chon_nhieu: a.chon_nhieu, thu_tu: Number(a.thu_tu) };
}

function taTC(a) {
  return { id: a.id, nhom_tuy_chon_id: Number(a.nhom_tuy_chon_id), ten: a.ten, phu_thu: Number(a.phu_thu), mac_dinh: a.mac_dinh, dang_dung: a.dang_dung };
}

function taTopping(a) {
  return { id: a.id, ten: a.ten, gia: Number(a.gia), dang_dung: a.dang_dung };
}

async function ghiCoCha(sql, params, khoaNgoai, message) {
  try {
    return await pool.query(sql, params);
  } catch (err) {
    if (err.code === '23503' && err.constraint === khoaNgoai) throw khongTimThay(message);
    throw err;
  }
}

// ---------------- /api/nhom-mon ----------------

async function nhomMonCrud(req, res) {
  if (req.method === 'GET') {
    const r = await truyVan('SELECT * FROM nhom_mon ORDER BY thu_tu, ten', []);
    res.json(r.rows.map(taNhomMon));
    return;
  }
  if (req.method === 'POST') {
    const body = docBody(req.body);
    const r = await pool.query(
      'INSERT INTO nhom_mon (ten, thu_tu, dang_hien) VALUES ($1,$2,$3) RETURNING *',
      [docTen(body.ten, 'ten', 60), truong(body, 'thu_tu', docThuTu, 0), truong(body, 'dang_hien', docBool, true)]
    );
    res.status(201).json(taNhomMon(r.rows[0]));
    return;
  }
  const id = docIdDuong(req.params.id, 'id');
  if (req.method === 'DELETE') {
    const r = await pool.query('DELETE FROM nhom_mon WHERE id=$1 RETURNING id', [id]);
    banGhi(r, 'Nhóm món không tồn tại');
    res.json({ deleted: true, id });
    return;
  }
  const body = docBody(req.body);
  const r = await pool.query(
    'UPDATE nhom_mon SET ten=COALESCE($2,ten), thu_tu=COALESCE($3,thu_tu), dang_hien=COALESCE($4,dang_hien) WHERE id=$1 RETURNING *',
    [id, truong(body, 'ten', v => docTen(v, 'ten', 60), null),
      truong(body, 'thu_tu', docThuTu, null), truong(body, 'dang_hien', docBool, null)]
  );
  res.json(taNhomMon(banGhi(r, 'Nhóm món không tồn tại')));
}

function phamViChiNhanh(req, cnId) {
  if (req.nguoiDung.vai_tro !== 'QUAN_LY') return cnId;
  const hienTai = req.nguoiDung.chi_nhanh_id;
  if (!Number.isSafeInteger(hienTai) || hienTai < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Quản lý chưa được gán chi nhánh hợp lệ');
  }
  const id = cnId ?? hienTai;
  kiemTraChiNhanh(req, id);
  return id;
}

async function monGet(req, res) {
  const q = req.query;
  const dk = [];
  const cnId = phamViChiNhanh(req, q.chi_nhanh_id === undefined ? null : docIdDuong(q.chi_nhanh_id, 'chi_nhanh_id'));
  const params = cnId === null ? [] : [cnId];
  if (q.nhom_mon_id !== undefined && q.nhom_mon_id !== '') {
    params.push(docIdDuong(q.nhom_mon_id, 'nhom_mon_id'));
    dk.push('m.nhom_mon_id = $' + params.length);
  }
  if (q.dang_ban !== undefined && q.dang_ban !== '') {
    if (typeof q.dang_ban !== 'string' || !['true', 'false'].includes(q.dang_ban.toLowerCase())) {
      throw validation('dang_ban phải là true hoặc false');
    }
    params.push(q.dang_ban.toLowerCase() === 'true');
    dk.push('m.dang_ban = $' + params.length);
  }
  if (q.q !== undefined && (typeof q.q !== 'string' || q.q.includes('\0'))) {
    throw validation('q phải là chuỗi hợp lệ');
  }
  if (q.q) {
    params.push('%' + q.q + '%');
    dk.push('m.ten ILIKE $' + params.length);
  }
  const where = dk.length ? ' WHERE ' + dk.join(' AND ') : '';
  const onCn = cnId === null ? '' : ' AND mcn.chi_nhanh_id = $1';
  const r = await pool.query(
    'SELECT m.*, mcn.gia_co_ban, mcn.het_hang, mcn.chi_nhanh_id ' +
      'FROM mon m LEFT JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id' + onCn + where,
    params
  );
  res.json(r.rows);
}

function docNhomId(value, ten) {
  return docIdDuong(value, ten, true);
}

const THEM_MON = 'INSERT INTO mon (nhom_mon_id, ten, mo_ta, anh_url, dang_ban) VALUES ($1,$2,$3,$4,$5) RETURNING *';

function docGiaHangLoat(value) {
  const body = docBodyMonChiNhanh(value, ['pham_vi', 'chi_nhanh_ids', 'gia_mac_dinh', 'gia_ngoai_le']);
  const toanChuoi = body.pham_vi === 'TOAN_CHUOI';
  const ids = toanChuoi ? [] : body.chi_nhanh_ids;
  if (toanChuoi ? Object.hasOwn(body, 'chi_nhanh_ids')
      : body.pham_vi !== 'CHI_NHANH' || !Array.isArray(ids) || !ids.length ||
        !ids.every(id => Number.isSafeInteger(id) && id > 0) || new Set(ids).size !== ids.length) {
    throw validation('Phạm vi cấu hình giá không hợp lệ');
  }
  function giaJson(gia, ten) {
    if (!Number.isSafeInteger(gia)) throw validation(ten + ' phải là số nguyên JSON');
    return docGia(gia, ten, GIA_MAX);
  }
  const macDinh = giaJson(body.gia_mac_dinh, 'gia_mac_dinh');
  const ngoaiLe = Object.hasOwn(body, 'gia_ngoai_le') ? body.gia_ngoai_le : [];
  if (!Array.isArray(ngoaiLe)) throw validation('gia_ngoai_le phải là mảng');
  const giaTheoId = new Map();
  for (const entry of ngoaiLe) {
    const { chi_nhanh_id: id, gia_co_ban: gia } = docBodyMonChiNhanh(entry, ['chi_nhanh_id', 'gia_co_ban']);
    if (!Number.isSafeInteger(id) || id <= 0 || giaTheoId.has(id)) throw validation('Chi nhánh ngoại lệ không hợp lệ hoặc bị trùng');
    giaTheoId.set(id, giaJson(gia, 'gia_co_ban'));
  }
  return { toanChuoi, ids, macDinh, giaTheoId };
}

async function capNhatGiaHangLoat(client, monId, { toanChuoi, ids, macDinh, giaTheoId }) {
  const { rows } = await client.query(
    'SELECT id FROM chi_nhanh WHERE ($1::boolean OR id = ANY($2::bigint[])) ORDER BY id FOR KEY SHARE',
    [toanChuoi, ids]
  );
  if (!toanChuoi && rows.length !== ids.length) throw khongTimThay('Chi nhánh không tồn tại');
  if (!rows.length) throw validation('Chưa có chi nhánh để cấu hình giá');
  const phamVi = new Set(rows.map(row => row.id));
  if ([...giaTheoId.keys()].some(id => !phamVi.has(id))) throw validation('Chi nhánh ngoại lệ nằm ngoài phạm vi cấu hình');
  const chiNhanhIds = [...phamVi];
  const result = await client.query(
    `INSERT INTO mon_chi_nhanh (mon_id, chi_nhanh_id, gia_co_ban)
     SELECT $1, cn.id, cn.gia FROM unnest($2::bigint[], $3::bigint[]) AS cn(id, gia) ORDER BY cn.id
     ON CONFLICT (mon_id, chi_nhanh_id) DO UPDATE SET gia_co_ban = EXCLUDED.gia_co_ban
     RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang`,
    [monId, chiNhanhIds, chiNhanhIds.map(id => giaTheoId.get(id) ?? macDinh)]
  );
  return result.rows;
}

async function monPost(req, res) {
  const body = docBody(req.body);
  const thamSo = [docNhomId(body.nhom_mon_id, 'nhom_mon_id'), docTen(body.ten, 'ten', 120),
    truong(body, 'mo_ta', docChuoiNullable, null), truong(body, 'anh_url', docAnhUrl, null),
    truong(body, 'dang_ban', docBool, true)];
  if (!Object.hasOwn(body, 'cau_hinh_gia')) {
    const r = await ghiCoCha(THEM_MON, thamSo, 'fk_mon_nhom_mon', 'Nhóm món không tồn tại');
    return res.status(201).json(r.rows[0]);
  }
  const cauHinh = docGiaHangLoat(body.cau_hinh_gia);
  try {
    const mon = await trongGiaoDich(async client => {
      const { rows: [moi] } = await client.query(THEM_MON, thamSo);
      const bangGia = await capNhatGiaHangLoat(client, moi.id, cauHinh);
      return { ...moi, gia_chi_nhanh: bangGia };
    });
    res.status(201).json(mon);
  } catch (err) {
    if (err.code === '23503' && err.constraint === 'fk_mon_nhom_mon') throw khongTimThay('Nhóm món không tồn tại');
    throw err;
  }
}

async function monPutGiaHangLoat(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const cauHinh = docGiaHangLoat(req.body);
  const bangGia = await trongGiaoDich(async client => {
    banGhi(await client.query('SELECT id FROM mon WHERE id = $1 FOR NO KEY UPDATE', [id]), 'Món không tồn tại');
    return capNhatGiaHangLoat(client, id, cauHinh);
  });
  res.json({ mon_id: id, gia_chi_nhanh: bangGia });
}

async function monPut(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  const r = await ghiCoCha(
    'UPDATE mon SET nhom_mon_id=COALESCE($2,nhom_mon_id), ten=COALESCE($3,ten), ' +
      'mo_ta=CASE WHEN $4 THEN $5 ELSE mo_ta END, anh_url=CASE WHEN $6 THEN $7 ELSE anh_url END, ' +
      'dang_ban=COALESCE($8,dang_ban) WHERE id=$1 RETURNING *',
    [id, truong(body, 'nhom_mon_id', docNhomId, null), truong(body, 'ten', v => docTen(v, 'ten', 120), null),
      Object.hasOwn(body, 'mo_ta'), truong(body, 'mo_ta', docChuoiNullable, null),
      Object.hasOwn(body, 'anh_url'), truong(body, 'anh_url', docAnhUrl, null),
      truong(body, 'dang_ban', docBool, null)],
    'fk_mon_nhom_mon', 'Nhóm món không tồn tại'
  );
  res.json(banGhi(r, 'Món không tồn tại'));
}

function docBodyMonChiNhanh(body, truongChoPhep) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some((key) => !truongChoPhep.includes(key))) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  return body;
}

async function monPutChiNhanh(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const cnId = docIdDuong(req.params.cnid, 'cnid');
  const body = docBodyMonChiNhanh(req.body, ['gia_co_ban', 'het_hang']);
  if (!Number.isInteger(body.gia_co_ban)) {
    throw new AppError(400, 'VALIDATION', 'gia_co_ban phải là số nguyên JSON');
  }
  const giaCoBan = docGia(body.gia_co_ban, 'gia_co_ban', GIA_MAX);
  const hetHang = Object.hasOwn(body, 'het_hang') ? docBool(body.het_hang, 'het_hang') : null;

  try {
    const r = await pool.query(
      `INSERT INTO mon_chi_nhanh (mon_id, chi_nhanh_id, gia_co_ban, het_hang)
       VALUES ($1, $2, $3, COALESCE($4::boolean, FALSE))
       ON CONFLICT (mon_id, chi_nhanh_id) DO UPDATE
         SET gia_co_ban = EXCLUDED.gia_co_ban,
             het_hang = COALESCE($4::boolean, mon_chi_nhanh.het_hang)
       RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang`,
      [id, cnId, giaCoBan, hetHang]
    );
    res.json(r.rows[0]);
  } catch (err) {
    if (err.code === '23503' && err.constraint === 'fk_mcn_mon') {
      throw new AppError(404, 'NOT_FOUND', 'Món không tồn tại');
    }
    if (err.code === '23503' && err.constraint === 'fk_mcn_chi_nhanh') {
      throw new AppError(404, 'NOT_FOUND', 'Chi nhánh không tồn tại');
    }
    throw err;
  }
}

async function monPatchHetHang(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const cnId = phamViChiNhanh(req, docIdDuong(req.params.cnid, 'cnid'));
  const body = docBodyMonChiNhanh(req.body, ['het_hang']);
  const hetHang = docBool(body.het_hang, 'het_hang');
  const r = await trongGiaoDich(async (client) => {
    phamViChiNhanh(await docNhanVienKhiGhi(client, req), cnId);
    return client.query(
      `UPDATE mon_chi_nhanh SET het_hang = $3
      WHERE mon_id = $1 AND chi_nhanh_id = $2
      RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang`,
      [id, cnId, hetHang]
    );
  });
  if (!r.rows[0]) throw new AppError(404, 'NOT_FOUND', 'Món chưa có cấu hình tại chi nhánh');
  res.json(r.rows[0]);
}

const THIET_LAP = {
  tuyChon: {
    keys: ['nhom_tuy_chon_ids', 'nhom_tuy_chon_id', 'nhom_tuy_chon'],
    kiem: 'SELECT id FROM nhom_tuy_chon WHERE id=ANY($1::bigint[]) ORDER BY id FOR KEY SHARE',
    xoa: 'DELETE FROM mon_tuy_chon WHERE mon_id=$1',
    them: 'INSERT INTO mon_tuy_chon (mon_id, nhom_tuy_chon_id) SELECT $1, id FROM unnest($2::bigint[]) AS ref(id)',
    message: 'Nhóm tùy chọn không tồn tại',
  },
  topping: {
    keys: ['topping_ids', 'topping_id', 'topping'],
    scalar: 'topping_id',
    kiem: 'SELECT id FROM topping WHERE id=ANY($1::bigint[]) ORDER BY id FOR KEY SHARE',
    xoa: 'DELETE FROM mon_topping WHERE mon_id=$1',
    them: 'INSERT INTO mon_topping (mon_id, topping_id) SELECT $1, id FROM unnest($2::bigint[]) AS ref(id)',
    message: 'Topping không tồn tại',
  },
};

async function ganDanhSach(req, res, cauHinh) {
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  const keys = cauHinh.keys.filter(key => Object.hasOwn(body, key));
  if (keys.length !== 1) throw validation('Gửi đúng một trường danh sách ID');
  const key = keys[0];
  const value = body[key];
  const ids = Array.isArray(value) ? value : key === cauHinh.scalar ? [value] : null;
  if (!ids) throw validation(key + ' phải là mảng ID');
  const unique = [...new Set(ids.map(value => docIdDuong(value, key, true)))];

  const result = await trongGiaoDich(async (client) => {
    // Hai lượt thay toàn bộ liên kết của cùng món phải tuần tự trên khóa dòng món.
    banGhi(await client.query('SELECT id FROM mon WHERE id=$1 FOR UPDATE', [id]), 'Món không tồn tại');
    if (unique.length) {
      const { rowCount } = await client.query(cauHinh.kiem, [unique]);
      if (rowCount !== unique.length) throw khongTimThay(cauHinh.message);
    }
    const deleted = (await client.query(cauHinh.xoa, [id])).rowCount;
    const inserted = unique.length ? (await client.query(cauHinh.them, [id, unique])).rowCount : 0;
    return { inserted, deleted };
  });
  res.json(result);
}

function monPutTuyChon(req, res) {
  return ganDanhSach(req, res, THIET_LAP.tuyChon);
}

function monPutTopping(req, res) {
  return ganDanhSach(req, res, THIET_LAP.topping);
}

async function monDelete(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  banGhi(await pool.query('DELETE FROM mon WHERE id=$1 RETURNING id', [id]), 'Món không tồn tại');
  res.json({ deleted: true, id });
}

// ---------------- nhom-tuy-chon ----------------

async function nhomTuyChonGet(req, res) {
  const r = await truyVan('SELECT * FROM nhom_tuy_chon ORDER BY thu_tu, ten', []);
  res.json(r.rows.map(taNhomTC));
}

async function nhomTuyChonPost(req, res) {
  const body = docBody(req.body);
  const r = await pool.query(
    'INSERT INTO nhom_tuy_chon (ten, bat_buoc, chon_nhieu, thu_tu) VALUES ($1,$2,$3,$4) RETURNING *',
    [docTen(body.ten, 'ten', 50), truong(body, 'bat_buoc', docBool, true),
      truong(body, 'chon_nhieu', docBool, false), truong(body, 'thu_tu', docThuTu, 0)]
  );
  res.status(201).json(taNhomTC(r.rows[0]));
}

async function nhomTuyChonPut(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  const r = await pool.query(
    'UPDATE nhom_tuy_chon SET ten=COALESCE($2,ten), bat_buoc=COALESCE($3,bat_buoc), ' +
      'chon_nhieu=COALESCE($4,chon_nhieu), thu_tu=COALESCE($5,thu_tu) WHERE id=$1 RETURNING *',
    [id, truong(body, 'ten', v => docTen(v, 'ten', 50), null), truong(body, 'bat_buoc', docBool, null),
      truong(body, 'chon_nhieu', docBool, null), truong(body, 'thu_tu', docThuTu, null)]
  );
  res.json(taNhomTC(banGhi(r, 'Nhóm tùy chọn không tồn tại')));
}

// ---------------- tuy-chon ----------------

async function tuyChonGet(req, res) {
  const r = await truyVan('SELECT t.*, nt.ten AS nhom_ten FROM tuy_chon t LEFT JOIN nhom_tuy_chon nt ON nt.id=t.nhom_tuy_chon_id ORDER BY nt.thu_tu, nt.ten, t.ten', []);
  res.json(r.rows.map(taTC));
}

function docPhuThu(value, ten) {
  return docGia(value, ten, PHU_THU_MAX);
}

async function tuyChonPost(req, res) {
  const body = docBody(req.body);
  const r = await ghiCoCha(
    'INSERT INTO tuy_chon (nhom_tuy_chon_id, ten, phu_thu, mac_dinh, dang_dung) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [docNhomId(body.nhom_tuy_chon_id, 'nhom_tuy_chon_id'), docTen(body.ten, 'ten', 50),
      truong(body, 'phu_thu', docPhuThu, 0), truong(body, 'mac_dinh', docBool, false),
      truong(body, 'dang_dung', docBool, true)],
    'fk_tuy_chon_nhom', 'Nhóm tùy chọn không tồn tại'
  );
  res.status(201).json(taTC(r.rows[0]));
}

async function tuyChonPut(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  const r = await ghiCoCha(
    'UPDATE tuy_chon SET nhom_tuy_chon_id=COALESCE($2,nhom_tuy_chon_id), ten=COALESCE($3,ten), ' +
      'phu_thu=COALESCE($4,phu_thu), mac_dinh=COALESCE($5,mac_dinh), dang_dung=COALESCE($6,dang_dung) ' +
      'WHERE id=$1 RETURNING *',
    [id, truong(body, 'nhom_tuy_chon_id', docNhomId, null), truong(body, 'ten', v => docTen(v, 'ten', 50), null),
      truong(body, 'phu_thu', docPhuThu, null), truong(body, 'mac_dinh', docBool, null),
      truong(body, 'dang_dung', docBool, null)],
    'fk_tuy_chon_nhom', 'Nhóm tùy chọn không tồn tại'
  );
  res.json(taTC(banGhi(r, 'Tùy chọn không tồn tại')));
}

// ---------------- topping ----------------

async function toppingGet(req, res) {
  const r = await truyVan('SELECT * FROM topping ORDER BY ten', []);
  res.json(r.rows.map(taTopping));
}

async function toppingPost(req, res) {
  const body = docBody(req.body);
  const r = await pool.query(
    'INSERT INTO topping (ten, gia, dang_dung) VALUES ($1,$2,$3) RETURNING *',
    [docTen(body.ten, 'ten', 60), docPhuThu(body.gia, 'gia'), truong(body, 'dang_dung', docBool, true)]
  );
  res.status(201).json(taTopping(r.rows[0]));
}

async function toppingPut(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  const r = await pool.query(
    'UPDATE topping SET ten=COALESCE($2,ten), gia=COALESCE($3,gia), dang_dung=COALESCE($4,dang_dung) ' +
      'WHERE id=$1 RETURNING *',
    [id, truong(body, 'ten', v => docTen(v, 'ten', 60), null), truong(body, 'gia', docPhuThu, null),
      truong(body, 'dang_dung', docBool, null)]
  );
  res.json(taTopping(banGhi(r, 'Topping không tồn tại')));
}

module.exports = {
  nhomMonCrud,
  monGet,
  monPost,
  monPut,
  monPutChiNhanh,
  monPutGiaHangLoat,
  monPatchHetHang,
  monPutTuyChon,
  monPutTopping,
  monDelete,
  nhomTuyChonGet,
  nhomTuyChonPost,
  nhomTuyChonPut,
  tuyChonGet,
  tuyChonPost,
  tuyChonPut,
  toppingGet,
  toppingPost,
  toppingPut,
};
