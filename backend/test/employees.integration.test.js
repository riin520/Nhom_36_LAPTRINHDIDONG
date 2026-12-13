const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { taoMoiTruong, bam, kiemTraLoi, kiemTraNhanVien } = require('./support/employeeIntegration');

const batSql = process.env.N36_EMPLOYEE_SQL_TEST === '1';
const api = '/api/nguoi-dung';
const thieu = Number.MAX_SAFE_INTEGER;
let qa;

before(async () => {
  if (!batSql) return;
  qa = taoMoiTruong();
  await qa.batDau();
  const { rowCount } = await qa.db.truyVan('SELECT id FROM chi_nhanh WHERE id = $1', [thieu]);
  assert.equal(rowCount, 0, 'Cần một ID chi nhánh hợp lệ chưa tồn tại');
});

after(async () => {
  await qa?.ketThuc();
});

function ca(ten, run) {
  test(ten, { skip: !batSql && 'Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1' }, async () => {
    try {
      await run();
    } catch (err) {
      if (!/^[0-9A-Z]{5}$/.test(err.code ?? '')) throw err;
      // PostgreSQL có thể kèm giá trị input trong detail. Chỉ hiển thị SQLSTATE.
      throw new Error('PostgreSQL integration thất bại, SQLSTATE=' + err.code);
    }
  });
}

function patch(id, body) {
  assert.ok(qa.idDaTao.has(id), 'PATCH cập nhật chỉ dành cho tài khoản fixture');
  return qa.goi('PATCH', api + '/' + id, body);
}

function datKhoa(id, biKhoa) {
  assert.ok(qa.idDaTao.has(id), 'PATCH khóa chỉ dành cho tài khoản fixture');
  return qa.goi('PATCH', api + '/' + id + '/khoa', { bi_khoa: biKhoa });
}

function thanhCong(r) {
  assert.equal(r.status, 200);
  kiemTraNhanVien(r.body);
  return r.body;
}

async function lichSu(id) {
  return (await qa.db.truyVan('SELECT * FROM ca_lam WHERE nguoi_dung_id = $1 ORDER BY id', [id])).rows;
}

async function khongDoi(id, snapshot) {
  assert.equal(bam(await qa.docNhanVien(id)), bam(snapshot), 'Tài khoản thay đổi ngoài dự kiến');
}

ca('GET / danh sách khớp oracle SQL độc lập, ca đóng xuyên chi nhánh và ca mở bị loại', async () => {
  const hienTai = await qa.taoChiNhanh();
  const cu = await qa.taoChiNhanh();
  const coCa = await qa.taoNhanVien(await qa.bodyMoi(hienTai.id));
  const chuaCoCa = await qa.taoNhanVien(await qa.bodyMoi(hienTai.id));
  thanhCong(await datKhoa(chuaCoCa.id, true));
  await qa.db.trongGiaoDich(async (client) => {
    await qa.taoCa(client, coCa.id, hienTai.id, 'DA_DONG');
    await qa.taoCa(client, coCa.id, cu.id, 'DA_DONG');
    await qa.taoCa(client, coCa.id, hienTai.id, 'DANG_MO');
  });

  // Đọc ba tập dữ liệu riêng rồi ghép ở JS, độc lập với COUNT JOIN của controller.
  const oracle = await qa.db.voiClient(async (client) => {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    try {
      const { rows: users } = await client.query(
        'SELECT id, ho_ten, sdt, email, vai_tro, chi_nhanh_id, bi_khoa, tao_luc FROM nguoi_dung'
      );
      const { rows: branches } = await client.query('SELECT id, ten FROM chi_nhanh');
      const { rows: shifts } = await client.query('SELECT nguoi_dung_id, trang_thai FROM ca_lam');
      const tenChiNhanh = new Map(branches.map((b) => [b.id, b.ten]));
      const daDong = new Map();
      for (const shift of shifts) {
        if (shift.trang_thai === 'DA_DONG') {
          daDong.set(shift.nguoi_dung_id, (daDong.get(shift.nguoi_dung_id) ?? 0) + 1);
        }
      }
      return users.filter((u) => u.vai_tro === 'QUAN_LY').sort((a, b) => b.id - a.id).map((u) => ({
        ...u, tao_luc: u.tao_luc.toISOString(), chi_nhanh_ten: tenChiNhanh.get(u.chi_nhanh_id),
        so_ca_da_lam: daDong.get(u.id) ?? 0,
      }));
    } finally {
      await client.query('ROLLBACK');
    }
  });
  const r = await qa.goi('GET', api);
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body));
  for (const row of r.body) kiemTraNhanVien(row);
  // Sắp thứ tự key trước khi băm để không phụ thuộc thứ tự khai báo cột.
  const chuanHoa = (rows) => rows.map((row) => Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b))));
  assert.equal(bam(chuanHoa(r.body)), bam(chuanHoa(oracle)), 'GET khác oracle độc lập');
  const byId = new Map(r.body.map((row) => [row.id, row]));
  assert.equal(byId.get(coCa.id).so_ca_da_lam, 2);
  assert.equal(byId.get(coCa.id).chi_nhanh_ten, hienTai.ten);
  assert.equal(byId.get(chuaCoCa.id).so_ca_da_lam, 0);
  assert.equal(byId.get(chuaCoCa.id).bi_khoa, true);
  assert.ok(r.body.every((row, i) => i === 0 || row.id < r.body[i - 1].id));
  console.log(JSON.stringify({ oracleGet: { soQuanLy: oracle.length, coLichSuXuyenChiNhanh: 2, caMoTinhVao: 0, chuaCoCaDong: 0 } }));
});

ca('POST / lưu giá trị server, bcrypt 10, đăng nhập fixture, email null và phân biệt hoa thường', async () => {
  const cn = await qa.taoChiNhanh();
  const body = await qa.bodyMoi(cn.id);
  const created = await qa.taoNhanVien(body);
  const row = await qa.docNhanVien(created.id);
  assert.equal(row.vai_tro, 'QUAN_LY');
  assert.equal(row.bi_khoa, false);
  assert.equal(row.diem_tich_luy, 0);
  assert.equal(row.chi_nhanh_id, cn.id);
  assert.equal(row.email, null);
  assert.equal(created.so_ca_da_lam, 0);
  assert.equal(created.chi_nhanh_ten, cn.ten);
  assert.equal(bcrypt.getRounds(row.mat_khau_hash), 10);
  assert.ok(await bcrypt.compare(body.mat_khau, row.mat_khau_hash), 'Hash không khớp mật khẩu fixture');
  const login = await qa.goi('POST', '/api/auth/dang-nhap', { sdt: body.sdt, mat_khau: body.mat_khau });
  assert.equal(login.status, 200);
  assert.ok(typeof login.body.token === 'string' && login.body.token.length > 0);
  assert.equal(login.body.vai_tro, 'QUAN_LY');
  const nullEmail = await qa.taoNhanVien({ ...await qa.bodyMoi(cn.id), email: null });
  assert.equal((await qa.docNhanVien(nullEmail.id)).email, null);
  const thuong = qa.emailMoi().toLowerCase();
  const hoa = thuong.replace(/^./, (c) => c.toUpperCase());
  const mot = await qa.taoNhanVien({ ...await qa.bodyMoi(cn.id), email: '  ' + hoa + '  ' });
  const hai = await qa.taoNhanVien({ ...await qa.bodyMoi(cn.id), email: thuong });
  assert.equal((await qa.docNhanVien(mot.id)).email, hoa);
  assert.equal((await qa.docNhanVien(hai.id)).email, thuong);
});

ca('POST / trùng SĐT-email trên toàn bảng và lỗi chi nhánh không tạo tài khoản', async () => {
  const cn = await qa.taoChiNhanh();
  const tamNghi = await qa.taoChiNhanh(false);
  const khach = await qa.taoTaiKhoanNgoaiPhamVi('KHACH', await bcrypt.hash(qa.matKhau, 10));
  const body = await qa.bodyMoi(cn.id);
  kiemTraLoi(await qa.goi('POST', api, { ...body, sdt: khach.sdt }), 409, 'SDT_DA_TON_TAI');
  kiemTraLoi(await qa.goi('POST', api, { ...body, email: khach.email }), 409, 'EMAIL_DA_TON_TAI');
  kiemTraLoi(await qa.goi('POST', api, { ...body, chi_nhanh_id: thieu }), 404, 'CHI_NHANH_KHONG_TON_TAI');
  kiemTraLoi(await qa.goi('POST', api, { ...body, chi_nhanh_id: tamNghi.id }), 409, 'CHI_NHANH_TAM_NGHI');
  assert.equal(await qa.demSdt([body.sdt]), 0);
  assert.equal(await qa.demSdt([khach.sdt]), 1);
});

ca('PATCH hồ sơ / từng trường, email null, điều chuyển và giữ nguyên hash, vai trò, lịch sử', async () => {
  const a = await qa.taoChiNhanh();
  const b = await qa.taoChiNhanh();
  const move = await qa.taoNhanVien(await qa.bodyMoi(a.id));
  const truoc = await qa.docNhanVien(move.id);
  await qa.db.trongGiaoDich(async (client) => {
    await qa.taoCa(client, move.id, a.id, 'DA_DONG');
    await qa.taoCa(client, move.id, b.id, 'DA_DONG');
  });
  const lichSuTruoc = bam(await lichSu(move.id));
  const ten = qa.tenMoi();
  const sdt = await qa.sdtMoi();
  const email = qa.emailMoi();
  for (const [change, expected] of [
    [{ ho_ten: '  ' + ten + '  ' }, { ho_ten: ten }],
    [{ sdt }, { sdt }],
    [{ email: '  ' + email + '  ' }, { email }],
    [{ email: null }, { email: null }],
  ]) {
    const rowTruoc = await qa.docNhanVien(move.id);
    const body = thanhCong(await patch(move.id, change));
    assert.equal(body.so_ca_da_lam, 2);
    assert.equal(bam(await qa.docNhanVien(move.id)), bam({ ...rowTruoc, ...expected }), 'PATCH sửa ngoài trường gửi');
  }
  const nhieuTen = qa.tenMoi();
  const updated = thanhCong(await patch(move.id, { ho_ten: nhieuTen, email, chi_nhanh_id: b.id }));
  assert.equal(updated.id, move.id);
  assert.equal(updated.chi_nhanh_ten, b.ten);
  assert.equal(updated.so_ca_da_lam, 2);
  assert.equal(bam(await qa.docNhanVien(move.id)), bam({
    ...truoc, ho_ten: nhieuTen, sdt, email, chi_nhanh_id: b.id,
  }));
  assert.equal(bam(await lichSu(move.id)), lichSuTruoc);
});

ca('PATCH hồ sơ / ca mở ở chi nhánh cũ, chi nhánh hiện tại tạm nghỉ và rollback lỗi chi nhánh', async () => {
  const a = await qa.taoChiNhanh();
  const b = await qa.taoChiNhanh();
  const ngung = await qa.taoChiNhanh(false);
  const u = await qa.taoNhanVien(await qa.bodyMoi(a.id));
  const caId = await qa.db.trongGiaoDich((client) => qa.taoCa(client, u.id, b.id, 'DANG_MO'));
  const ten = qa.tenMoi();
  assert.equal(thanhCong(await patch(u.id, { ho_ten: ten })).ho_ten, ten);
  await qa.db.truyVan('UPDATE chi_nhanh SET dang_hoat_dong = FALSE WHERE id = $1', [a.id]);
  assert.equal(thanhCong(await patch(u.id, { chi_nhanh_id: a.id })).chi_nhanh_id, a.id);
  const afterRename = await qa.docNhanVien(u.id);
  kiemTraLoi(await patch(u.id, { chi_nhanh_id: b.id, ho_ten: qa.tenMoi() }), 409, 'NHAN_VIEN_DANG_CO_CA_MO');
  await khongDoi(u.id, afterRename);
  await qa.db.truyVan("UPDATE ca_lam SET trang_thai = 'DA_DONG', dong_luc = now() WHERE id = $1", [caId]);
  kiemTraLoi(await patch(u.id, { chi_nhanh_id: thieu, ho_ten: qa.tenMoi() }), 404, 'CHI_NHANH_KHONG_TON_TAI');
  await khongDoi(u.id, afterRename);
  kiemTraLoi(await patch(u.id, { chi_nhanh_id: ngung.id, ho_ten: qa.tenMoi() }), 409, 'CHI_NHANH_TAM_NGHI');
  await khongDoi(u.id, afterRename);
});

ca('PATCH hồ sơ / lỗi unique rollback nhiều trường và hai PATCH từ chối ID ngoài phạm vi', async () => {
  const cn = await qa.taoChiNhanh();
  const u = await qa.taoNhanVien(await qa.bodyMoi(cn.id));
  const hash = await bcrypt.hash(qa.matKhau, 10);
  const khach = await qa.taoTaiKhoanNgoaiPhamVi('KHACH', hash);
  const owner = await qa.taoTaiKhoanNgoaiPhamVi('CHU_CHUOI', hash);
  const truoc = await qa.docNhanVien(u.id);
  for (const [body, code] of [
    [{ ho_ten: qa.tenMoi(), sdt: khach.sdt }, 'SDT_DA_TON_TAI'],
    [{ ho_ten: qa.tenMoi(), email: khach.email }, 'EMAIL_DA_TON_TAI'],
  ]) {
    kiemTraLoi(await patch(u.id, body), 409, code);
    await khongDoi(u.id, truoc);
  }
  for (const id of [owner.id, khach.id, thieu]) {
    kiemTraLoi(await qa.goi('PATCH', api + '/' + id, { ho_ten: qa.tenMoi() }), 404, 'NOT_FOUND');
    kiemTraLoi(await qa.goi('PATCH', api + '/' + id + '/khoa', { bi_khoa: true }), 404, 'NOT_FOUND');
  }
});

ca('PATCH khóa/mở / đăng nhập, JWT cũ, trạng thái lặp, tài khoản khác và ca mở', async () => {
  const cn = await qa.taoChiNhanh();
  const body = await qa.bodyMoi(cn.id);
  const u = await qa.taoNhanVien(body);
  const other = await qa.taoNhanVien(await qa.bodyMoi(cn.id));
  await qa.db.trongGiaoDich(async (client) => {
    await qa.taoCa(client, u.id, cn.id, 'DA_DONG');
    await qa.taoCa(client, other.id, cn.id, 'DANG_MO');
  });
  const uTruoc = await qa.docNhanVien(u.id);
  const otherTruoc = await qa.docNhanVien(other.id);
  const caTruoc = [bam(await lichSu(u.id)), bam(await lichSu(other.id))];
  const credentials = { sdt: body.sdt, mat_khau: body.mat_khau };
  const login = () => qa.goi('POST', '/api/auth/dang-nhap', credentials);
  const daNhap = await login();
  assert.equal(daNhap.status, 200);
  const token = daNhap.body.token;
  assert.ok(typeof token === 'string' && token.length > 0);
  const toi = () => qa.goi('GET', '/api/auth/toi', undefined, token);
  for (const flag of [true, true, false, false]) {
    const r = thanhCong(await datKhoa(u.id, flag));
    assert.equal(r.bi_khoa, flag);
    assert.equal(r.so_ca_da_lam, 1);
    assert.equal(bam(await qa.docNhanVien(u.id)), bam({ ...uTruoc, bi_khoa: flag }));
    if (flag) {
      kiemTraLoi(await toi(), 403, 'TAI_KHOAN_BI_KHOA');
      kiemTraLoi(await login(), 403, 'TAI_KHOAN_BI_KHOA');
    } else {
      assert.equal((await toi()).status, 200);
    }
  }
  kiemTraLoi(await datKhoa(other.id, true), 409, 'NHAN_VIEN_DANG_CO_CA_MO');
  await khongDoi(other.id, otherTruoc);
  assert.deepEqual([bam(await lichSu(u.id)), bam(await lichSu(other.id))], caTruoc);
});

for (const kind of ['SDT', 'EMAIL']) {
  ca('POST đồng thời / ' + kind + ' duy nhất trả đúng một 201 và một 409', async () => {
    const cn = await qa.taoChiNhanh();
    const mot = await qa.bodyMoi(cn.id);
    const hai = await qa.bodyMoi(cn.id);
    if (kind === 'SDT') {
      hai.sdt = mot.sdt;
    } else {
      mot.email = hai.email = qa.emailMoi();
    }
    const rs = await Promise.allSettled([qa.goi('POST', api, mot), qa.goi('POST', api, hai)]);
    const responses = rs.map((r) => {
      if (r.status === 'rejected') throw r.reason;
      return r.value;
    });
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const created = responses.find((r) => r.status === 201).body;
    kiemTraNhanVien(created);
    qa.idDaTao.add(created.id);
    kiemTraLoi(responses.find((r) => r.status === 409), 409, kind + '_DA_TON_TAI');
    assert.equal(await qa.demSdt([mot.sdt, hai.sdt]), 1);
    if (kind === 'EMAIL') {
      const { rows: [row] } = await qa.db.truyVan('SELECT count(*) AS n FROM nguoi_dung WHERE email = $1', [mot.email]);
      assert.equal(row.n, 1);
    }
  });
}

function giuTask(tasks, task) {
  tasks.push(task);
  task.catch(() => {});
  return task;
}

async function mongRollback(run, marker) {
  try {
    await run();
  } catch (err) {
    if (err !== marker) throw err;
    return;
  }
  assert.fail('Giao dịch fixture phải rollback theo chủ đích');
}

const MAU_KHOA_NV = 'SELECT vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung%FOR UPDATE';

ca('PATCH đồng thời / quan sát hai phiên chờ khóa và giữ cả hai trường', async () => {
  const cn = await qa.taoChiNhanh();
  const nv = await qa.taoNhanVien(await qa.bodyMoi(cn.id));
  const truoc = await qa.docNhanVien(nv.id);
  const hoTen = qa.tenMoi();
  const email = qa.emailMoi();
  const tasks = [];
  try {
    await qa.db.trongGiaoDich(async (client) => {
      const holder = await qa.pid(client);
      await client.query('SELECT id FROM nguoi_dung WHERE id = $1 FOR UPDATE', [nv.id]);
      giuTask(tasks, patch(nv.id, { ho_ten: hoTen }));
      const first = await qa.doiKhoa([holder], MAU_KHOA_NV);
      giuTask(tasks, patch(nv.id, { email }));
      await qa.doiKhoa([holder, first], MAU_KHOA_NV, [first]);
    });
    for (const r of await Promise.all(tasks)) thanhCong(r);
    assert.equal(bam(await qa.docNhanVien(nv.id)), bam({ ...truoc, ho_ten: hoTen, email }));
    console.log('Khóa nhân viên: quan sát hai PATCH chờ; commit; cả họ tên và email được giữ');
  } finally {
    await Promise.allSettled(tasks);
  }
});

for (const [action, rollback] of [['khóa', false], ['điều chuyển', false], ['điều chuyển', true]]) {
  ca('Giao thức P1 mô phỏng / PATCH ' + action + ' chờ ca ' + (rollback ? 'rollback' : 'commit'), async () => {
    const a = await qa.taoChiNhanh();
    const b = await qa.taoChiNhanh();
    const nv = await qa.taoNhanVien(await qa.bodyMoi(a.id));
    const truoc = await qa.docNhanVien(nv.id);
    const cancel = new Error('rollback fixture mở ca');
    const tasks = [];
    const write = () => qa.db.trongGiaoDich(async (client) => {
      const holder = await qa.pid(client);
      await client.query('SELECT id FROM nguoi_dung WHERE id = $1 FOR UPDATE', [nv.id]);
      await qa.taoCa(client, nv.id, a.id, 'DANG_MO');
      giuTask(tasks, action === 'khóa' ? datKhoa(nv.id, true) : patch(nv.id, { chi_nhanh_id: b.id }));
      await qa.doiKhoa([holder], MAU_KHOA_NV);
      if (rollback) throw cancel;
    });
    try {
      if (rollback) await mongRollback(write, cancel);
      else await write();
      const r = await tasks[0];
      const shifts = await lichSu(nv.id);
      if (rollback) {
        assert.equal(thanhCong(r).chi_nhanh_id, b.id);
        assert.equal(shifts.length, 0);
        assert.equal(bam(await qa.docNhanVien(nv.id)), bam({ ...truoc, chi_nhanh_id: b.id }));
      } else {
        kiemTraLoi(r, 409, 'NHAN_VIEN_DANG_CO_CA_MO');
        assert.equal(shifts.length, 1);
        assert.equal(shifts[0].trang_thai, 'DANG_MO');
        await khongDoi(nv.id, truoc);
      }
      console.log('Khóa nhân viên: PATCH ' + action + ' chờ giao dịch ca; ' + (rollback ? 'rollback → 200' : 'commit → 409'));
    } finally {
      await Promise.allSettled(tasks);
    }
  });
}

const SQL_TAM_NGHI = 'UPDATE chi_nhanh SET dang_hoat_dong = FALSE WHERE id = $1';

ca('FOR SHARE / chi nhánh commit tạm nghỉ trước, POST chờ rồi từ chối', async () => {
  const cn = await qa.taoChiNhanh();
  const body = await qa.bodyMoi(cn.id);
  const tasks = [];
  try {
    await qa.db.trongGiaoDich(async (client) => {
      const holder = await qa.pid(client);
      await client.query(SQL_TAM_NGHI, [cn.id]);
      giuTask(tasks, qa.goi('POST', api, body));
      await qa.doiKhoa([holder], 'SELECT ten, dang_hoat_dong FROM chi_nhanh%FOR SHARE');
    });
    kiemTraLoi(await tasks[0], 409, 'CHI_NHANH_TAM_NGHI');
    assert.equal(await qa.demSdt([body.sdt]), 0);
    console.log('Khóa chi nhánh: POST FOR SHARE chờ cập nhật chi nhánh; commit → 409, không INSERT');
  } finally {
    await Promise.allSettled(tasks);
  }
});

ca('FOR SHARE / POST giữ khóa trước, UPDATE trạng thái chờ POST commit', async () => {
  const cn = await qa.taoChiNhanh();
  const body = await qa.bodyMoi(cn.id);
  const hash = await bcrypt.hash(qa.matKhau, 10);
  const cancel = new Error('rollback tài khoản chặn unique');
  const tasks = [];
  try {
    // Bản ghi tạm giữ unique SĐT để dừng POST sau khi đã lấy FOR SHARE.
    await mongRollback(() => qa.db.trongGiaoDich(async (client) => {
      const holder = await qa.pid(client);
      await client.query(
        "INSERT INTO nguoi_dung (ho_ten, sdt, mat_khau_hash, vai_tro) VALUES ($1, $2, $3, 'KHACH')",
        [qa.tenMoi(), body.sdt, hash]
      );
      giuTask(tasks, qa.goi('POST', api, body));
      const apiPid = await qa.doiKhoa([holder], 'INSERT INTO nguoi_dung %');
      giuTask(tasks, qa.db.trongGiaoDich((writer) => writer.query(SQL_TAM_NGHI, [cn.id])));
      await qa.doiKhoa([apiPid], SQL_TAM_NGHI);
      throw cancel;
    }), cancel);
    const [r, update] = await Promise.all(tasks);
    assert.equal(r.status, 201);
    kiemTraNhanVien(r.body);
    qa.idDaTao.add(r.body.id);
    assert.equal(update.rowCount, 1);
    const { rows: [row] } = await qa.db.truyVan('SELECT dang_hoat_dong FROM chi_nhanh WHERE id = $1', [cn.id]);
    assert.equal(row.dang_hoat_dong, false);
    assert.equal((await qa.docNhanVien(r.body.id)).chi_nhanh_id, cn.id);
    assert.equal(await qa.demSdt([body.sdt]), 1);
    console.log('Khóa chi nhánh: POST chờ unique, UPDATE chờ POST; rollback chặn unique → POST 201 → UPDATE commit');
  } finally {
    await Promise.allSettled(tasks);
  }
});
