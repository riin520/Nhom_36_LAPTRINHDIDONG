'use strict';

const assert = require('node:assert/strict');
const { randomBytes, randomInt } = require('node:crypto');
const { appendFileSync } = require('node:fs');
const { isAbsolute } = require('node:path');
const { before, after, test } = require('node:test');
const bcrypt = require('bcryptjs');
const qa = require('./support/orderStatusIntegration');

const enabled = process.env[qa.CUSTOMER_FLAG] === '1';
const evidence = process.env.N36_CUSTOMER_EVIDENCE;
const history = '/api/khach/toi/lich-su-don';
const points = '/api/khach/toi/diem';
const register = '/api/auth/dang-ky';
const login = '/api/auth/dang-nhap';
let db;
let http;
let cleanupBlocked = false;

function emit(row) {
  if (evidence) appendFileSync(evidence, JSON.stringify(row) + '\n');
}

const sequencesSql =
  "SELECT sequencename,last_value::text FROM pg_sequences WHERE schemaname='public' AND sequencename=ANY($1::text[]) ORDER BY 1";
const trackedSequences = ['seq_ma_don','nguoi_dung_id_seq','lich_su_diem_id_seq','don_hang_log_id_seq'];
let sequenceBefore;

before(async () => {
  if (!enabled) return;
  if (evidence) assert.ok(isAbsolute(evidence), 'Use an absolute evidence path');
  db = await qa.startDatabase('customer');
  sequenceBefore = (await db.tester.query(sequencesSql, [trackedSequences])).rows;
  emit({ type: 'preflight', ...db.initial, sequence: db.sequence, trackedSequences: sequenceBefore });
  http = await qa.createHttp(db);
});

after(async () => {
  if (!db) return;
  try {
    if (http) await http.stop();
    const tracked = (await db.tester.query(sequencesSql,[trackedSequences])).rows;
    assert.deepEqual(tracked.map(r=>r.sequencename), sequenceBefore.map(r=>r.sequencename));
    assert.equal(tracked.find(r=>r.sequencename==='seq_ma_don').last_value,
      sequenceBefore.find(r=>r.sequencename==='seq_ma_don').last_value);
    emit({ type: 'sequence-results', before: sequenceBefore, after: tracked });
  } finally {
    const result = await db.finish();
    assert.deepEqual(result.sequence, db.sequence);
    emit({ type: 'final', ...result, remainingFixtures: 0 });
  }
});

function scenario(id, name, run) {
  test(id + ' ' + name, { skip: !enabled && qa.CUSTOMER_FLAG + ' is opt-out', timeout: 45000 }, async () => {
    assert.equal(cleanupBlocked, false, 'Previous fixture cleanup failed');
    const fixture = qa.fixture(db, id, emit);
    const plans = [];
    let blocked = false;
    try {
      try {
        await run(fixture, plans, data=>emit({ caseId: id, ...data }));
      } finally {
        try {
          await http.drain();
          await fixture.cleanup(plans.length ? async (client,ledger) => {
            for (const plan of plans) await plan(client,ledger);
          } : undefined);
        } catch (error) {
          blocked = true;
          cleanupBlocked = true;
          throw error;
        }
      }
    } catch (error) {
      const at = error.stack?.match(/customer\.integration\.test\.js:\d+/)?.[0];
      emit({ type: 'outcome', id, status: blocked ? 'BLOCKED' : 'FAIL', at, code: error.code });
      throw new Error(id + ' ' + (error.code || error.name) + ' at ' + at);
    }
    emit({ type: 'outcome', id, status: 'PASS' });
  });
}

async function send(method, path, body, token, status, code) {
  const result=await http.call(method,path,body,{token}).promise;
  assert.equal(result.status,status);
  if (code) assert.equal(result.body.error?.code,code);
  return result.body;
}

const read = (path,token,status=200,code) => send('GET',path,undefined,token,status,code);
const post = (path,body,status=200,code) => send('POST',path,body,undefined,status,code);
const rows = async (sql, params) => (await db.observer.query(sql,params)).rows;
const phone = () => '0' + String(randomInt(1000000000,9999999999));

scenario('F6-PG01', 'registration, login, identity and locked token through HTTP', async (f, plans, record) => {
  const nonce=randomBytes(8).toString('hex');
  const hoTen='QA customer '+nonce;
  const sdt=phone(), otherSdt=phone();
  assert.notEqual(sdt,otherSdt);
  const email=nonce+'@example.test';
  const matKhau=randomBytes(16).toString('hex');
  const signup={ho_ten:hoTen,sdt,email,mat_khau:matKhau,vai_tro:'CHU_CHUOI',chi_nhanh_id:1};
  assert.deepEqual(await rows('SELECT 1 FROM nguoi_dung WHERE sdt=ANY($1::text[]) OR email=$2',[[sdt,otherSdt],email]),[]);
  plans.push(async (client,ledger) => {
    const found=(await client.query('SELECT id::text,ho_ten,email FROM nguoi_dung WHERE sdt=ANY($1::text[])',[[sdt,otherSdt]])).rows;
    for (const row of found) {
      assert.ok(row.ho_ten===hoTen && row.email===email);
      ledger.created('nguoi_dung',[row.id]);
    }
  });
  const result=await post(register,signup,201);
  assert.deepEqual([result.vai_tro,result.chi_nhanh_id,result.diem_tich_luy],['KHACH',null,0]);
  assert.ok(!Object.hasOwn(result,'mat_khau_hash'));
  const [stored]=await rows('SELECT id::text, mat_khau_hash FROM nguoi_dung WHERE sdt=$1',[sdt]);
  assert.equal(stored.id,String(result.id));
  assert.ok(await bcrypt.compare(matKhau,stored.mat_khau_hash));
  await post(register,signup,409,'SDT_DA_TON_TAI');
  await post(register,{...signup,sdt:otherSdt},409,'EMAIL_DA_TON_TAI');
  const actor=await post(login,{sdt,mat_khau:matKhau});
  const profile=await read('/api/auth/toi',actor.token);
  assert.deepEqual(profile,result);
  await post(login,{sdt,mat_khau:randomBytes(16).toString('hex')},401,'SAI_THONG_TIN');
  await read('/api/auth/toi',http.token(result.id,{expires: -1}),401,'UNAUTHORIZED');
  await f.write(async client=>{
    const result=await client.query('UPDATE nguoi_dung SET bi_khoa=TRUE WHERE id=$1 AND sdt=$2 AND email=$3',
      [stored.id,sdt,email]);
    assert.equal(result.rowCount,1);
  });
  await read('/api/auth/toi',actor.token,403,'TAI_KHOAN_BI_KHOA');
  await post(login,{sdt,mat_khau:matKhau},403,'TAI_KHOAN_BI_KHOA');
  record({type:'auth-oracle',role:'KHACH',bcrypt:true,duplicatePhone:true,duplicateEmail:true,lockedLoginAndToken:true});
});

scenario('F6-PG02', 'member history and points match SQL through order state transitions', async (f, plans, record) => {
  const { owner,member,other,orders }=await f.write(async c=>{
    const lane=await f.lane(c);
    const owner=await f.person(c,'CHU_CHUOI');
    const member=await f.person(c,'KHACH');
    const other=await f.person(c,'KHACH');
    const promo=await f.voucher(c,lane);
    const money={owner:member,promo,discount:'10000'};
    const orders=[];
    orders.push(await f.order(c,lane,{...money,total:'29999',status:'DANG_PHA'}));
    orders.push(await f.order(c,lane,{...money,total:'19999',status:'DANG_PHA'}));
    orders.push(await f.order(c,lane,{...money,total:'39999'}));
    orders.push(await f.order(c,lane,{owner:other}));
    orders.push(await f.order(c,lane));
    return {owner,member,other,orders};
  });
  const memberIds=orders.slice(0,3).map(order=>order.id);
  plans.push(async (client,ledger)=>{
    const logs=(await client.query('SELECT id::text FROM don_hang_log WHERE don_hang_id=ANY($1::bigint[])',[memberIds])).rows;
    for(const row of logs) ledger.created('don_hang_log',[row.id]);
    const entries=(await client.query('SELECT id::text FROM lich_su_diem WHERE khach_id=$1 AND don_hang_id=ANY($2::bigint[])',
      [member.id,memberIds])).rows;
    for(const row of entries) ledger.created('lich_su_diem',[row.id]);
  });
  const token=http.token(member.id), staff=http.token(owner.id);
  await read(history,undefined,401,'UNAUTHORIZED');
  await read(history,staff,403,'FORBIDDEN');
  await read('/api/don-hang/'+orders[3].id,token,403,'FORBIDDEN');
  await read('/api/don-hang/'+orders[4].id,token,403,'FORBIDDEN');
  assert.deepEqual((await read(points,token)).lich_su_diem,[]);
  for(const order of orders.slice(0,2)){
    const path='/api/don-hang/'+order.id+'/trang-thai';
    await send('PATCH',path,{trang_thai:'HOAN_TAT'},staff,200);
    await send('PATCH',path,{trang_thai:'HOAN_TAT'},staff,409,'DON_DA_KET_THUC');
  }
  await send('PATCH','/api/don-hang/'+orders[2].id+'/trang-thai',{trang_thai:'HUY',ly_do_huy:'QA'},staff,200);
  const expected=await rows(
    "SELECT id::text,ma_don,trang_thai,thanh_tien::text,tao_luc FROM don_hang WHERE khach_id=$1 ORDER BY tao_luc DESC,don_hang.id DESC",
    [member.id]);
  const actual=(await read(history,token)).don_hang;
  assert.deepEqual(actual.map(row=>({...row,id:String(row.id),thanh_tien:String(row.thanh_tien)})),
    expected.map(row=>({...row,tao_luc:row.tao_luc.toISOString()})));
  assert.equal(expected.length,3);
  const detail=await read('/api/don-hang/'+orders[0].id,token);
  assert.deepEqual([detail.tong_tien_hang,detail.tien_giam,detail.thanh_tien],[29999,10000,19999]);
  const pointOracle=await rows(
    `SELECT id::text AS order_id, floor((tong_tien_hang-tien_giam)::numeric/10000)::int AS earned
       FROM don_hang WHERE khach_id=$1 AND trang_thai='HOAN_TAT' AND tong_tien_hang-tien_giam>=10000`,[member.id]);
  const result=await read(points,token);
  const ledger=await rows('SELECT don_hang_id::text,thay_doi FROM lich_su_diem WHERE khach_id=$1',[member.id]);
  assert.deepEqual(pointOracle,[{order_id:orders[0].id,earned:1}]);
  assert.deepEqual(ledger,[{don_hang_id:orders[0].id,thay_doi:1}]);
  assert.deepEqual(result.lich_su_diem.map(row=>({don_hang_id:String(row.don_hang_id),thay_doi:row.thay_doi})),ledger);
  assert.equal(result.diem_tich_luy,pointOracle.reduce((sum,row)=>sum+row.earned,0));
  assert.equal((await read(points,http.token(other.id))).diem_tich_luy,0);
  record({type:'points-oracle',privateHistory:actual.length,net:detail.thanh_tien,balance:result.diem_tich_luy,
    creditedEntries:ledger.length,thresholdNoCredit:true,cancelNoCredit:true,replayNoCredit:true});
});

scenario('F6-PG03', 'public rating and menu zero agree, and review write ACL is read-only', async (f,_plans,record)=>{
  const {lane,catalog}=await f.write(async c=>{
    const lane=await f.lane(c);
    return {lane,catalog:await f.catalog(c,lane)};
  });
  const actual=await read('/api/mon/'+catalog.dish.id+'/danh-gia');
  const menu=await read('/api/menu?chi_nhanh_id='+lane.branch.id);
  const displayed=menu.nhom.flatMap(group=>group.mon).find(mon=>String(mon.id)===catalog.dish.id);
  const [oracle]=await rows('SELECT count(*)::int AS count,coalesce(round(avg(so_sao),1),0)::float8 AS average FROM danh_gia WHERE mon_id=$1',[catalog.dish.id]);
  assert.deepEqual(actual,{id:Number(catalog.dish.id),diem_tb:oracle.average,so_luot_danh_gia:oracle.count});
  assert.deepEqual([displayed.diem_tb,displayed.so_danh_gia,displayed.so_luot_danh_gia],[0,0,0]);
  const { rows: [acl] }=await db.tester.query(
    `SELECT has_table_privilege('public.danh_gia','SELECT') AS can_read,
            has_table_privilege('public.danh_gia','INSERT') AS can_insert,
            EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.danh_gia'::regclass
              AND conname='uq_danh_gia_mot_lan' AND contype='u') AS duplicate_constraint`);
  assert.deepEqual(acl,{can_read:true,can_insert:false,duplicate_constraint:true});
  record({type:'review-read-oracle',...oracle,...acl,realWriteAndRace:'BLOCKED'});
});

scenario('F6-PG04', 'legacy guest provenance audit uses read-only metadata and counts', async (_f,_plans,record)=>{
  const [fk]=await rows(
    "SELECT confdeltype FROM pg_constraint WHERE conrelid='public.don_hang'::regclass AND conname='fk_don_hang_khach'");
  assert.deepEqual(fk,{confdeltype:'n'});
  const [counts]=await rows(
    `SELECT count(*)::int AS total,count(*) FILTER(WHERE khach_id IS NULL)::int AS guest_classified,
            count(*) FILTER(WHERE khach_id IS NOT NULL)::int AS member_classified
     FROM don_hang`);
  assert.equal(counts.total,66);
  assert.equal(counts.guest_classified+counts.member_classified,counts.total);
  record({type:'guest-metadata',...counts,foreignKeyDelete:'SET NULL',historicalOwnerDistinguishable:false});
});
