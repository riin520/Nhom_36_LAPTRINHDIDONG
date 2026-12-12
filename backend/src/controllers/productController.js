const { pool, truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { xacThuc, choPhep, kiemTraChiNhanh } = require('../middleware/auth');

const GIA_MAX = 10000000;

function soNVID(value) {
  const n = Number(value);
  if (!Number.isInteger(n)) {
    throw new AppError(400, 'VALIDATION', 'So phai la so nguyen');
  }
  return n;
}

function kiemTraGia(giaCoBan) {
  const n = soNVID(giaCoBan);
  if (n < 0 || n > GIA_MAX) {
    throw new AppError(400, 'GIA_KHONG_HOP_LE', 'Gia phai la so nguyen 0..10000000');
  }
  return n;
}

function kiemTraBool(value, ten) {
  if (typeof value !== 'boolean') {
    throw new AppError(400, 'VALIDATION', `${ten} phai la boolean`);
  }
  return value;
}

function kiemTraTen(value, tenGoc) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, 'VALIDATION', `${tenGoc} khong hop le`);
  }
  return value.trim();
}

async function docMonRoot(id) {
  const r = await pool.query('SELECT id FROM mon WHERE id=$1', [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Mon khong ton tai');
  return r.rows[0];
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

function taBan(a) {
  return { id: a.id, chi_nhanh_id: a.chi_nhanh_id, ten_ban: a.ten_ban, ma_qr: a.ma_qr, dang_dung: a.dang_dung, tao_luc: a.tao_luc };
}

async function docDoiCu(sql, params, msg) {
  const r = await pool.query(sql, params);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', msg || 'Khong tim thay');
  return r.rows[0];
}

// ---------------- /api/nhom-mon ----------------

async function nhomMonCrud(req, res) {
  switch (req.method) {
    case 'GET': {
      const r = await truyVan('SELECT * FROM nhom_mon ORDER BY thu_tu, ten', []);
      res.json(r.rows.map(taNhomMon));
      break;
    }
    case 'POST': {
      const ten = kiemTraTen(req.body?.ten, 'ten');
      const thuTu = soNVID(req.body?.thu_tu ?? 0);
      const dangHien = req.body?.dang_hien ?? true;
      kiemTraBool(dangHien, 'dang_hien');
      const r = await pool.query(
        `INSERT INTO nhom_mon (ten, thu_tu, dang_hien) VALUES ($1,$2,$3) RETURNING *`,
        [ten, thuTu, dangHien]
      );
      res.status(201).json(taNhomMon(r.rows[0]));
      break;
    }
    case 'PUT': {
      const id = soNVID(req.params.id);
      await docMonRootIdNhomMon(id);
      const ten = req.body?.ten !== undefined ? kiemTraTen(req.body.ten, 'ten') : null;
      const thuTu = req.body?.thu_tu !== undefined ? soNVID(req.body.thu_tu) : null;
      const dangHien = req.body?.dang_hien !== undefined ? kiemTraBool(req.body.dang_hien, 'dang_hien') : null;
      const r = await pool.query(
        `UPDATE nhom_mon SET ten=$1, thu_tu=$2, dang_hien=$3 WHERE id=$4 RETURNING *`,
        [ten, thuTu, dangHien, id]
      );
      res.json(taNhomMon(r.rows[0]));
      break;
    }
    case 'DELETE': {
      const id = soNVID(req.params.id);
      await docMonRootIdNhomMon(id);
      const r = await pool.query('DELETE FROM nhom_mon WHERE id=$1 RETURNING id', [id]);
      if (r.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Nhom mon khong ton tai');
      res.json({ deleted: true, id });
      break;
    }
    default:
      res.json({ error: { code: 'METHOD_NOT_ALLOWED', message: `Bo chua ho tro ${req.method}` } });
  }
}

function docMonRootIdNhomMon(id) {
  return pool.query('SELECT id FROM nhom_mon WHERE id=$1', [id]).then((r) => {
    if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Nhom mon khong ton tai');
    return r.rows[0];
  });
}

// ---------------- /api/mon ----------------

function docIdDuong(value, ten) {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(400, 'VALIDATION', `${ten} phai la so nguyen duong hop le`);
  }
  return id;
}

function phamViChiNhanh(req, cnId) {
  if (req.nguoiDung.vai_tro !== 'QUAN_LY') return cnId;
  const hienTai = req.nguoiDung.chi_nhanh_id;
  if (!Number.isSafeInteger(hienTai) || hienTai < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Quan ly chua duoc gan chi nhanh hop le');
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
    params.push(soNVID(q.nhom_mon_id));
    dk.push(`m.nhom_mon_id = $${params.length}`);
  }
  if (q.dang_ban !== undefined && q.dang_ban !== '') {
    params.push(String(q.dang_ban).toLowerCase() === 'true');
    dk.push(`m.dang_ban = $${params.length}`);
  }
  const qSearch = typeof q.q === 'string' ? q.q : '';
  if (qSearch) {
    params.push(`%${qSearch}%`);
    dk.push(`m.ten ILIKE $${params.length}`);
  }
  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';

  const onCn = cnId === null ? '' : ' AND mcn.chi_nhanh_id = $1';
  const r = await pool.query(
    `SELECT m.*, mcn.gia_co_ban, mcn.het_hang, mcn.chi_nhanh_id
       FROM mon m
       LEFT JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id${onCn}${where}`,
    params
  );
  res.json(r.rows);
}

async function monPost(req, res) {
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const nhomMonId = soNVID(req.body?.nhom_mon_id);
  const moTa = req.body?.mo_ta;
  const anhUrl = req.body?.anh_url;
  const dangBan = req.body?.dang_ban ?? true;
  const cn = Number(req.nguoiDung.chi_nhanh_id);

  kiemTraChiNhanh(req, cn);
  if (moTa !== undefined && typeof moTa !== 'string') throw new AppError(400, 'VALIDATION', 'mo_ta phai la chuoi');
  if (anhUrl !== undefined && typeof anhUrl !== 'string') throw new AppError(400, 'VALIDATION', 'anh_url phai la chuoi');
  kiemTraBool(dangBan, 'dang_ban');

  const r = await pool.query(
    `INSERT INTO mon (nhom_mon_id, ten, mo_ta, anh_url, dang_ban)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [nhomMonId, ten, moTa, anhUrl, dangBan]
  );
  const monId = r.rows[0].id;

  let final;
  if (cn) {
    await pool.query(
      `INSERT INTO mon_chi_nhanh (mon_id, chi_nhanh_id, gia_co_ban, het_hang)
       VALUES ($1, $2, $3, FALSE)`,
      [monId, cn, kiemTraGia(req.body?.gia_co_ban ?? 0)]
    );
    final = await pool.query(
      `SELECT m.*, mcn.gia_co_ban, mcn.het_hang, mcn.chi_nhanh_id
         FROM mon m JOIN mon_chi_nhanh mcn ON mcn.mon_id=m.id AND mcn.chi_nhanh_id=$2
        WHERE m.id=$1`,
      [monId, cn]
    );
  } else {
    final = await pool.query('SELECT * FROM mon WHERE id=$1', [monId]);
  }
  res.status(201).json(final.rows[0]);
}

async function monPut(req, res) {
  const id = soNVID(req.params.id);
  kiemTraChiNhanh(req, req.nguoiDung.chi_nhanh_id);
  await docMonRoot(id);

  const r = await pool.query(
    `SELECT m.*, mcn.chi_nhanh_id FROM mon m
       LEFT JOIN mon_chi_nhanh mcn ON mcn.mon_id=m.id AND mcn.chi_nhanh_id=$2
      WHERE m.id=$1`,
    [id, Number(req.nguoiDung.chi_nhanh_id)]
  );
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Mon khong ton tai');

  const body = req.body || {};
  const data = {
    nhom_mon_id: body.nhom_mon_id !== undefined ? soNVID(body.nhom_mon_id) : null,
    ten: body.ten !== undefined ? kiemTraTen(body.ten, 'ten') : r.rows[0].ten,
    mo_ta: body.mo_ta !== undefined ? body.mo_ta : r.rows[0].mo_ta,
    anh_url: body.anh_url !== undefined ? body.anh_url : r.rows[0].anh_url,
    dang_ban: body.dang_ban !== undefined ? kiemTraBool(body.dang_ban, 'dang_ban') : r.rows[0].dang_ban,
  };
  const final = await pool.query(
    `UPDATE mon SET nhom_mon_id=$2, ten=$3, mo_ta=$4, anh_url=$5, dang_ban=$6 WHERE id=$1 RETURNING *`,
    [id, data.nhom_mon_id, data.ten, data.mo_ta, data.anh_url, data.dang_ban]
  );
  res.json(final.rows[0]);
}

function docBodyMonChiNhanh(body, truongChoPhep) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some((key) => !truongChoPhep.includes(key))) {
    throw new AppError(400, 'VALIDATION', 'Body khong hop le');
  }
  return body;
}

async function monPutChiNhanh(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const cnId = docIdDuong(req.params.cnid, 'cnid');
  const body = docBodyMonChiNhanh(req.body, ['gia_co_ban', 'het_hang']);
  if (!Number.isInteger(body.gia_co_ban)) {
    throw new AppError(400, 'VALIDATION', 'gia_co_ban phai la so nguyen JSON');
  }
  const giaCoBan = kiemTraGia(body.gia_co_ban);
  const hetHang = Object.hasOwn(body, 'het_hang') ? kiemTraBool(body.het_hang, 'het_hang') : null;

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
      throw new AppError(404, 'NOT_FOUND', 'Mon khong ton tai');
    }
    if (err.code === '23503' && err.constraint === 'fk_mcn_chi_nhanh') {
      throw new AppError(404, 'NOT_FOUND', 'Chi nhanh khong ton tai');
    }
    throw err;
  }
}

async function monPatchHetHang(req, res) {
  const id = docIdDuong(req.params.id, 'id');
  const cnId = phamViChiNhanh(req, docIdDuong(req.params.cnid, 'cnid'));
  const body = docBodyMonChiNhanh(req.body, ['het_hang']);
  const hetHang = kiemTraBool(body.het_hang, 'het_hang');
  const r = await pool.query(
    `UPDATE mon_chi_nhanh SET het_hang = $3
      WHERE mon_id = $1 AND chi_nhanh_id = $2
      RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang`,
    [id, cnId, hetHang]
  );
  if (!r.rows[0]) throw new AppError(404, 'NOT_FOUND', 'Mon chua co cau hinh tai chi nhanh');
  res.json(r.rows[0]);
}

async function monPutTuyChon(req, res) {
  const id = soNVID(req.params.id);
  kiemTraChiNhanh(req, Number(req.nguoiDung.chi_nhanh_id));
  await docMonRoot(id);

  const ids = (Array.isArray(req.body?.nhom_tuy_chon_id)
    ? req.body.nhom_tuy_chon_id
    : Array.isArray(req.body?.nhom_tuy_chon_ids)
      ? req.body.nhom_tuy_chon_ids
      : req.body?.nhom_tuy_chon_id !== undefined
        ? req.body.nhom_tuy_chon_id
        : (Array.isArray(req.body?.nhom_tuy_chon) ? req.body.nhom_tuy_chon : []));
  if (!ids) throw new AppError(400, 'VALIDATION', 'phan hoi phai la mang nhom_tuy_chon');

  const unique = [...new Set((ids || []).map(soNVID))];
  for (const nhomId of unique) {
    await docDoiCu(`SELECT id FROM nhom_tuy_chon WHERE id=$1`, [nhomId], 'Nhom tuy chon khong ton tai');
  }

  const delR = await pool.query(`DELETE FROM mon_tuy_chon WHERE mon_id=$1`, [id]);
  if (unique.length > 0) {
    const values = [];
    const params = [id];
    for (const nhomId of unique) {
      values.push(`(${params.length}, ${params.push(nhomId)})`);
    }
    const ins = await pool.query(
      `INSERT INTO mon_tuy_chon (mon_id, nhom_tuy_chon_id) VALUES ${values.join(', ')} RETURNING *`,
      params
    );
    res.json({ inserted: ins.rows.length, deleted: delR.rowCount });
  } else {
    res.json({ inserted: 0, deleted: delR.rowCount });
  }
}

async function monPutTopping(req, res) {
  const id = soNVID(req.params.id);
  kiemTraChiNhanh(req, Number(req.nguoiDung.chi_nhanh_id));
  await docMonRoot(id);

  const ids = Array.isArray(req.body?.topping_id)
    ? req.body.topping_id
    : Array.isArray(req.body?.topping_ids)
      ? req.body.topping_ids
      : (req.body?.topping_id !== undefined
        ? [req.body.topping_id]
        : Array.isArray(req.body?.topping) ? req.body.topping : []);
  if (!ids) throw new AppError(400, 'VALIDATION', 'phan hoi phai la mang topping');

  const unique = [...new Set((ids || []).map(soNVID))];
  for (const toppingId of unique) {
    await docDoiCu(`SELECT id FROM topping WHERE id=$1`, [toppingId], 'Topping khong ton tai');
  }

  const delR = await pool.query(`DELETE FROM mon_topping WHERE mon_id=$1`, [id]);
  if (unique.length > 0) {
    const values = [];
    const params = [id];
    for (const toppingId of unique) {
      values.push(`(${params.length}, ${params.push(toppingId)})`);
    }
    const ins = await pool.query(
      `INSERT INTO mon_topping (mon_id, topping_id) VALUES ${values.join(', ')} RETURNING *`,
      params
    );
    res.json({ inserted: ins.rows.length, deleted: delR.rowCount });
  } else {
    res.json({ inserted: 0, deleted: delR.rowCount });
  }
}

async function monDelete(req, res) {
  const id = soNVID(req.params.id);
  await docMonRoot(id);
  const r = await pool.query('DELETE FROM mon WHERE id=$1 RETURNING id', [id]);
  if (r.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Mon khong ton tai');
  res.json({ deleted: true, id });
}

// ---------------- nhom-tuy-chon ----------------

async function nhomTuyChonGet(req, res) {
  const r = await truyVan('SELECT * FROM nhom_tuy_chon ORDER BY thu_tu, ten', []);
  res.json(r.rows.map(taNhomTC));
}

async function nhomTuyChonPost(req, res) {
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const batBuoc = kiemTraBool(req.body?.bat_buoc ?? true, 'bat_buoc');
  const chonNhieu = kiemTraBool(req.body?.chon_nhieu ?? false, 'chon_nhieu');
  const thuTu = soNVID(req.body?.thu_tu ?? 0);
  const r = await pool.query(
    `INSERT INTO nhom_tuy_chon (ten, bat_buoc, chon_nhieu, thu_tu) VALUES ($1,$2,$3,$4) RETURNING *`,
    [ten, batBuoc, chonNhieu, thuTu]
  );
  res.status(201).json(taNhomTC(r.rows[0]));
}

async function nhomTuyChonPut(req, res) {
  const id = soNVID(req.params.id);
  await docDoiCu('SELECT id FROM nhom_tuy_chon WHERE id=$1', [id], 'Nhom tuy chon khong ton tai');
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const batBuoc = kiemTraBool(req.body?.bat_buoc ?? true, 'bat_buoc');
  const chonNhieu = kiemTraBool(req.body?.chon_nhieu ?? false, 'chon_nhieu');
  const thuTu = soNVID(req.body?.thu_tu ?? 0);
  const r = await pool.query(
    `UPDATE nhom_tuy_chon SET ten=$1, bat_buoc=$2, chon_nhieu=$3, thu_tu=$4 WHERE id=$5 RETURNING *`,
    [ten, batBuoc, chonNhieu, thuTu, id]
  );
  res.json(taNhomTC(r.rows[0]));
}

// ---------------- tuy-chon ----------------

async function tuyChonGet(req, res) {
  const r = await truyVan('SELECT t.*, nt.ten AS nhom_ten FROM tuy_chon t LEFT JOIN nhom_tuy_chon nt ON nt.id=t.nhom_tuy_chon_id ORDER BY nt.thu_tu, nt.ten, t.ten', []);
  res.json(r.rows.map(taTC));
}

async function tuyChonPost(req, res) {
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const nhomId = soNVID(req.body?.nhom_tuy_chon_id);
  const phuThu = kiemTraGia2(req.body?.phu_thu ?? 0);
  const macDinh = kiemTraBool(req.body?.mac_dinh ?? false, 'mac_dinh');
  const dangDung = kiemTraBool(req.body?.dang_dung ?? true, 'dang_dung');
  const r = await pool.query(
    `INSERT INTO tuy_chon (nhom_tuy_chon_id, ten, phu_thu, mac_dinh, dang_dung) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [nhomId, ten, phuThu, macDinh, dangDung]
  );
  res.status(201).json(taTC(r.rows[0]));
}

async function tuyChonPut(req, res) {
  const id = soNVID(req.params.id);
  await docDoiCu('SELECT id FROM tuy_chon WHERE id=$1', [id], 'Tuy chon khong ton tai');
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const nhomId = soNVID(req.body?.nhom_tuy_chon_id);
  const phuThu = kiemTraGia2(req.body?.phu_thu ?? 0);
  const macDinh = kiemTraBool(req.body?.mac_dinh ?? false, 'mac_dinh');
  const dangDung = kiemTraBool(req.body?.dang_dung ?? true, 'dang_dung');
  const r = await pool.query(
    `UPDATE tuy_chon SET nhom_tuy_chon_id=$2, ten=$3, phu_thu=$4, mac_dinh=$5, dang_dung=$6 WHERE id=$1 RETURNING *`,
    [id, nhomId, ten, phuThu, macDinh, dangDung]
  );
  res.json(taTC(r.rows[0]));
}

function kiemTraGia2(value) {
  const n = soNVID(value);
  if (n < 0 || n > 1000000) throw new AppError(400, 'GIA_KHONG_HOP_LE', 'Phu thu phai 0..1000000');
  return n;
}

// ---------------- topping ----------------

async function toppingGet(req, res) {
  const r = await truyVan('SELECT * FROM topping ORDER BY ten', []);
  res.json(r.rows.map(taTopping));
}

async function toppingPost(req, res) {
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const gia = kiemTraGia3(req.body?.gia);
  const dangDung = kiemTraBool(req.body?.dang_dung ?? true, 'dang_dung');
  const r = await pool.query(
    `INSERT INTO topping (ten, gia, dang_dung) VALUES ($1,$2,$3) RETURNING *`,
    [ten, gia, dangDung]
  );
  res.status(201).json(taTopping(r.rows[0]));
}

async function toppingPut(req, res) {
  const id = soNVID(req.params.id);
  await docDoiCu('SELECT id FROM topping WHERE id=$1', [id], 'Topping khong ton tai');
  const ten = kiemTraTen(req.body?.ten, 'ten');
  const gia = kiemTraGia3(req.body?.gia);
  const dangDung = kiemTraBool(req.body?.dang_dung ?? true, 'dang_dung');
  const r = await pool.query(
    `UPDATE topping SET ten=$1, gia=$2, dang_dung=$3 WHERE id=$4 RETURNING *`,
    [ten, gia, dangDung, id]
  );
  res.json(taTopping(r.rows[0]));
}

function kiemTraGia3(value) {
  const n = soNVID(value);
  if (n < 0 || n > 1000000) throw new AppError(400, 'GIA_KHONG_HOP_LE', 'Gia topping phai 0..1000000');
  return n;
}

module.exports = {
  nhomMonCrud,
  monGet,
  monPost,
  monPut,
  monPutChiNhanh,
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
