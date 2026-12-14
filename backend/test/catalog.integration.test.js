'use strict';

const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { isAbsolute } = require('node:path');
const { test, before, after } = require('node:test');
const qa = require('./support/orderStatusIntegration');

const runSql = process.env[qa.CATALOG_FLAG] === '1';
const evidencePath = process.env.N36_CATALOG_EVIDENCE;
const missing = Number.MAX_SAFE_INTEGER;
let db;
let http;
let stopped = false;

function emit(event) {
  if (evidencePath) fs.appendFileSync(evidencePath, JSON.stringify(event) + '\n');
}

function expect(response, status, code) {
  const result = { status: response.status, code: response.body?.error?.code };
  if (result.status !== status || (code && result.code !== code)) {
    const e = new Error('Unexpected HTTP result');
    e.safe = { actual: result, expected: { status, code } };
    throw e;
  }
  return response.body;
}

function caseTest(id, name, action) {
  test(id + ' ' + name, { skip: !runSql && qa.CATALOG_FLAG + ' is opt-out', timeout: 45000 }, async () => {
    if (stopped) {
      emit({ type: 'outcome', id, status: 'BLOCKED' });
      throw new Error('Previous cohort cleanup was not verified');
    }
    const f = qa.fixture(db, id, emit);
    const plans = [];
    const record = data => emit({ caseId: id, ...data });
    let failure;
    let phase = 'test';
    try {
      await action({ f, plans, record });
    } catch (e) {
      failure = e;
    } finally {
      try {
        phase = 'cleanup';
        await http.drain();
        await f.cleanup(async (client, ledger) => {
          for (const plan of plans) await plan(client, ledger);
        });
        phase = 'test';
      } catch (e) {
        stopped = true;
        failure = e;
      }
    }
    if (failure) {
      const point = failure.stack?.split('\n').map(line => line.match(/catalog\.integration\.test\.js:\d+/)?.[0]).find(Boolean);
      const detail = { name: failure.code || failure.name, point, ...failure.safe };
      emit({ type: 'outcome', id, status: phase === 'cleanup' ? 'BLOCKED' : 'FAIL', phase, detail });
      throw new Error(id + ' ' + phase + ' ' + JSON.stringify(detail));
    }
    emit({ type: 'outcome', id, status: 'PASS' });
  });
}

before(async () => {
  if (!runSql) return;
  if (evidencePath && !isAbsolute(evidencePath)) throw new Error('Use an absolute path for evidence');
  db = await qa.startDatabase('catalog');
  emit({ type: 'preflight', digest: db.initial.digest, sequence: db.sequence });
  try {
    http = await qa.createHttp(db);
  } catch (error) {
    await db.finish();
    db = null;
    throw error;
  }
});

after(async () => {
  if (http) {
    try { await http.stop(); }
    finally {
      const result = await db.finish();
      emit({ type: 'final', ...result, remainingFixtures: 0 });
    }
  }
});

if (!runSql) {
  test('catalog integration opt-out stops before loading a database guard', async () => {
    await assert.rejects(qa.startDatabase('catalog'), /QA is disabled/);
  });
}

async function seed(f, extras) {
  return f.write(async client => {
    const a = await f.lane(client);
    const b = await f.lane(client);
    const owner = await f.person(client, 'CHU_CHUOI');
    const customer = await f.person(client, 'KHACH');
    const food = await f.catalog(client, a);
    const base = { a, b, owner, customer, food };
    return { ...base, ...await extras?.(client, base) };
  });
}

function call(method, path, data, actor, hook) {
  return http.call(method, '/api' + path, data, { token: actor && http.token(actor.id), hook });
}

async function send(method, path, data, actor, status = 200, code) {
  return expect(await call(method, path, data, actor).promise, status, code);
}

async function rows(sql, params = []) {
  return (await db.observer.query(sql, params)).rows;
}

function recordCreated(plans, table, sql, params, deletedId = () => null) {
  plans.push(async (client, ledger) => {
    const found = (await client.query(sql, params)).rows;
    assert.ok(found.length <= 1, 'Expected a unique fixture key');
    if (found.length) ledger.created(table, [found[0].id]);
    if (deletedId()) assert.equal(found.length, 0, 'Deleted fixture still exists');
  });
}

async function planCreate(plans, table, sql, params, deletedId) {
  assert.deepEqual(await rows(sql, params), [], 'HTTP fixture identity already in use');
  recordCreated(plans, table, sql, params, deletedId);
}

function planAssignment(plans, table, sql, parentId, initial, allowed) {
  plans.push(async (client, ledger) => {
    const found = (await client.query(sql, [parentId])).rows.map(row => row.id);
    assert.ok(found.every(id => allowed.includes(id)), 'Assignment references a row outside the cohort');
    for (const id of found) ledger.created(table, [parentId, id]);
    for (const id of initial) if (!found.includes(id)) ledger.deleted(table, [parentId, id]);
  });
}

function cart(boardId, food, extra = {}) {
  return {
    ban_id: Number(boardId), ...extra,
    mon: [{ mon_id: Number(food.dish.id), so_luong: 2,
      tuy_chon_id: [Number(food.choice.id)], topping_id: [Number(food.topping.id)] }],
  };
}

caseTest('05.01-PG01', 'menu SQL oracle and C14 filter combinations (zero, unconfigured, stock and inactive)', async ({f, plans, record}) => {
  const {a,b,owner,customer,food,other,hidden,disabled} = await seed(f, async (c, x) => {
    const group = { nhom_mon_id: x.food.dish.nhom_mon_id };
    const other = await f.add(c,'mon',{...group,ten:'QA branch B'});
    const hidden = await f.add(c,'mon',{...group,ten:'QA stopped',dang_ban:false});
    const hiddenGroup = await f.add(c,'nhom_mon',{ten:'QA hidden ' + randomBytes(5).toString('hex'),dang_hien:false});
    const disabled = await f.add(c,'mon',{nhom_mon_id:hiddenGroup.id,ten:'QA hidden group'});
    await f.add(c,'mon_chi_nhanh',{mon_id:other.id,chi_nhanh_id:x.b.branch.id,gia_co_ban:'2500'});
    for (const mon of [hidden, disabled]) await f.add(c,'mon_chi_nhanh',{mon_id:mon.id,chi_nhanh_id:x.a.branch.id,gia_co_ban:'2500'});
    return {other,hidden,disabled};
  });
  await f.write(async c => {
    assert.equal((await c.query('UPDATE mon_chi_nhanh SET gia_co_ban=0,het_hang=true WHERE mon_id=$1 AND chi_nhanh_id=$2',
      [food.dish.id,a.branch.id])).rowCount,1);
    assert.equal((await c.query('UPDATE mon SET mo_ta=$2,anh_url=$3 WHERE id=$1',
      [food.dish.id,'QA mô tả','https://example.com/cafe.jpg'])).rowCount,1);
  });
  const menu = id => send('GET','/menu?chi_nhanh_id='+id);
  const mA = await menu(a.branch.id);
  const mB = await menu(b.branch.id);
  const item = mA.nhom.flatMap(n => n.mon).find(m => String(m.id) === food.dish.id);
  assert.ok(item);
  const [price] = await rows('SELECT gia_co_ban::text,het_hang FROM mon_chi_nhanh WHERE mon_id=$1 AND chi_nhanh_id=$2',
    [food.dish.id,a.branch.id]);
  const [rating] = await rows('SELECT count(*)::int AS n, coalesce(round(avg(so_sao),1),0)::text AS avg FROM danh_gia WHERE mon_id=$1',[food.dish.id]);
  assert.deepEqual([item.gia,item.het_hang,item.mo_ta,item.anh_url,item.diem_tb,item.so_luot_danh_gia,item.so_danh_gia],
    [Number(price.gia_co_ban),price.het_hang,'QA mô tả','https://example.com/cafe.jpg',Number(rating.avg),rating.n,rating.n]);
  assert.ok(item.nhom_tuy_chon.some(g => g.tuy_chon.some(o => String(o.id) === food.choice.id)));
  assert.ok(item.topping.some(t => String(t.id) === food.topping.id));
  assert.ok(mA.nhom.flatMap(n=>n.mon).every(m=>![other.id,hidden.id,disabled.id].includes(String(m.id))));
  assert.deepEqual(mB.nhom.flatMap(n=>n.mon).map(m=>String(m.id)),[other.id]);
  const admin = await send('GET','/mon?nhom_mon_id='+food.dish.nhom_mon_id+'&dang_ban=true&q=branch',undefined,a.manager);
  assert.deepEqual(admin.map(m=>[String(m.id),m.gia_co_ban,m.chi_nhanh_id]),[[other.id,null,null]]);
  await send('GET','/mon?chi_nhanh_id='+b.branch.id,undefined,a.manager,403,'FORBIDDEN');
  await send('GET','/mon?chi_nhanh_id='+b.branch.id+'&dang_ban=true&q=branch',undefined,owner);
  await send('GET','/mon',undefined,customer,403,'FORBIDDEN');
  for (const filter of ['dang_ban=maybe','nhom_mon_id=0','q=a&q=b']) await send('GET','/mon?'+filter,undefined,owner,400,'VALIDATION');
  await send('GET','/menu?chi_nhanh_id=1&chi_nhanh_id=1',undefined,null,400,'VALIDATION');
  await send('GET','/menu?chi_nhanh_id='+missing,undefined,null,404,'NOT_FOUND');
  assert.equal(plans.length,0);
  record({type:'menu-oracle',zeroPrice:item.gia,configPresent:true,outOfStock:item.het_hang,ratingCount:rating.n});
});

caseTest('05.02-PG01', 'partial PUT, null clears only nullable fields and FK protects historical dish', async ({f,plans}) => {
  const {a,owner,food} = await seed(f,async(c,x)=>{
    const old = await f.order(c,x.a,{status:'HOAN_TAT'});
    await f.details(c,old,x.food);
  });
  const id=food.dish.id, group=food.dish.nhom_mon_id;
  const edited = await send('PUT','/mon/'+id,{mo_ta:'Mô tả QA',anh_url:'https://example.com/menu.png',dang_ban:false},owner);
  assert.equal(String(edited.nhom_mon_id),group);
  const cleared=await send('PUT','/mon/'+id,{mo_ta:null},owner);
  assert.deepEqual([cleared.mo_ta,cleared.anh_url,cleared.dang_ban],[null,edited.anh_url,false]);
  await send('PUT','/mon/'+id,{anh_url:'file:///tmp/example'},owner,400,'VALIDATION');
  await send('PUT','/mon/'+id,{nhom_mon_id:missing},owner,404,'NOT_FOUND');
  await send('PUT','/mon/'+missing,{ten:'QA'},owner,404,'NOT_FOUND');
  await send('DELETE','/mon/'+id,undefined,owner,409,'DU_LIEU_DANG_DUOC_SU_DUNG');
  await send('DELETE','/nhom-mon/'+group,undefined,owner,409,'DU_LIEU_DANG_DUOC_SU_DUNG');
  await send('PUT','/mon/'+id,{ten:'no'},a.manager,403,'FORBIDDEN');
  const groupName='QA '+randomBytes(6).toString('hex');
  await planCreate(plans,'nhom_mon','SELECT id::text FROM nhom_mon WHERE ten=$1',[groupName]);
  const n=await send('POST','/nhom-mon',{ten:groupName,dang_hien:false,thu_tu:23},owner,201);
  const p=await send('PUT','/nhom-mon/'+n.id,{ten:groupName},owner);
  assert.deepEqual([p.thu_tu,p.dang_hien],[23,false]);
  await send('POST','/nhom-mon',{ten:groupName},owner,409,'DU_LIEU_DA_TON_TAI');
  await send('DELETE','/nhom-mon/'+n.id,undefined,owner);
  await send('DELETE','/nhom-mon/'+n.id,undefined,owner,404,'NOT_FOUND');
});

caseTest('05.03-PG01', 'atomic owner root creation, missing FK and separate branch price write', async ({f,plans,record}) => {
  const {a,owner,food} = await seed(f);
  const n='QA dish '+randomBytes(6).toString('hex'), group=food.dish.nhom_mon_id;
  const byKey='SELECT id::text FROM mon WHERE nhom_mon_id=$1 AND ten=$2';
  await planCreate(plans,'mon',byKey,[group,n]);
  await send('POST','/mon',{nhom_mon_id:missing,ten:n},owner,404,'NOT_FOUND');
  await send('POST','/mon',{nhom_mon_id:Number(group),ten:n,dang_ban:null},owner,400,'VALIDATION');
  const dish=await send('POST','/mon',{nhom_mon_id:Number(group),ten:n,gia_co_ban:1},owner,201);
  assert.deepEqual(await rows('SELECT gia_co_ban FROM mon_chi_nhanh WHERE mon_id=$1',[dish.id]),[]);
  await send('POST','/mon',{nhom_mon_id:Number(group),ten:n},owner,409,'DU_LIEU_DA_TON_TAI');
  const url='/mon/'+dish.id+'/chi-nhanh/'+a.branch.id;
  plans.push(async (c,l)=>{
    const r=await c.query('SELECT mon_id::text,chi_nhanh_id::text FROM mon_chi_nhanh WHERE mon_id=$1 AND chi_nhanh_id=$2',
      [dish.id,a.branch.id]);
    if(r.rows.length) l.created('mon_chi_nhanh',[String(dish.id),a.branch.id]);
  });
  await send('PUT',url,{gia_co_ban:-1},owner,400,'GIA_KHONG_HOP_LE');
  assert.deepEqual(await rows('SELECT 1 FROM mon_chi_nhanh WHERE mon_id=$1',[dish.id]),[]);
  assert.equal((await send('PUT',url,{gia_co_ban:0},owner)).gia_co_ban,0);
  record({type:'root-oracle',initialBranchRows:0,priceAfterConfiguration:0,singleInsert:true});
});

caseTest('05.04-PG01', 'option-group, option and topping CRUD preserves omitted flags and amounts', async ({f,plans}) => {
  const {owner,food,a}=await seed(f);
  const suffix=randomBytes(6).toString('hex');
  const groupName='QA group '+suffix, optionName='QA option '+suffix, toppingName='QA topping '+suffix;
  await planCreate(plans,'nhom_tuy_chon','SELECT id::text FROM nhom_tuy_chon WHERE ten=$1',[groupName]);
  const group=await send('POST','/nhom-tuy-chon',{ten:groupName,bat_buoc:false,chon_nhieu:true,thu_tu:4},owner,201);
  const g=await send('PUT','/nhom-tuy-chon/'+group.id,{thu_tu:7},owner);
  assert.deepEqual([g.bat_buoc,g.chon_nhieu,g.thu_tu],[false,true,7]);
  await planCreate(plans,'tuy_chon','SELECT id::text FROM tuy_chon WHERE nhom_tuy_chon_id=$1 AND ten=$2',[group.id,optionName]);
  const option=await send('POST','/tuy-chon',{nhom_tuy_chon_id:group.id,ten:optionName,phu_thu:1250,mac_dinh:true,dang_dung:false},owner,201);
  assert.deepEqual(await send('PUT','/tuy-chon/'+option.id,{ten:optionName},owner),option);
  await send('POST','/tuy-chon',{nhom_tuy_chon_id:missing,ten:optionName},owner,404,'NOT_FOUND');
  await planCreate(plans,'topping','SELECT id::text FROM topping WHERE ten=$1',[toppingName]);
  const topping=await send('POST','/topping',{ten:toppingName,gia:0,dang_dung:false},owner,201);
  assert.deepEqual(await send('PUT','/topping/'+topping.id,{ten:toppingName},owner),topping);
  await send('PUT','/topping/'+food.topping.id,{gia:1000001},owner,400,'GIA_KHONG_HOP_LE');
  await send('PUT','/tuy-chon/'+option.id,{mac_dinh:null},owner,400,'VALIDATION');
  await send('PUT','/nhom-tuy-chon/'+group.id,{bat_buoc:true},a.manager,403,'FORBIDDEN');
});

for (const kind of [
  {id:'05.04-PG02',route:'tuy-chon',table:'mon_tuy_chon',key:'nhom_tuy_chon_ids',
    sql:'SELECT nhom_tuy_chon_id::text AS id FROM mon_tuy_chon WHERE mon_id=$1 ORDER BY nhom_tuy_chon_id'},
  {id:'05.04-PG03',route:'topping',table:'mon_topping',key:'topping_ids',
    sql:'SELECT topping_id::text AS id FROM mon_topping WHERE mon_id=$1 ORDER BY topping_id'},
]) caseTest(kind.id, 'assignment validates first, rolls back after DELETE, serializes concurrent replacements', async ({f,plans,record})=>{
  const {owner,food,one,two}=await seed(f,async(c)=>{
    const isChoice=kind.route==='tuy-chon';
    const table=isChoice?'nhom_tuy_chon':'topping';
    const add=()=>f.add(c,table,{ten:'QA '+randomBytes(6).toString('hex'),...(isChoice?{}:{gia:'2000'})});
    return {one:await add(),two:await add()};
  });
  const mon=food.dish.id;
  const base=kind.route==='tuy-chon'?food.choice.nhom_tuy_chon_id:food.topping.id;
  const url='/mon/'+mon+'/'+kind.route;
  const ids=async ()=>(await rows(kind.sql,[mon])).map(x=>x.id);
  const put = (list,hook)=>call('PUT',url,{[kind.key]:list},owner,hook);
  planAssignment(plans,kind.table,kind.sql,mon,[base],[base,one.id,two.id]);
  expect(await put([missing]).promise,404,'NOT_FOUND');
  expect(await put([0]).promise,400,'VALIDATION');
  const fail = await put([one.id],(phase,event)=>{
    if (phase==='before' && event.sql.startsWith('INSERT INTO '+kind.table+' ')) throw new Error('QA fault');
  }).promise;
  expect(fail,500,'INTERNAL');
  assert.deepEqual(await ids(),[base]);
  const gate=http.gate(new RegExp('^DELETE FROM '+kind.table+' '));
  const first=put([one.id,one.id],gate.hook);
  let second;
  try {
    const lock=await gate.reached();
    second=put([two.id]);
    record({type:'lock', ...await http.observe(second,lock,/^SELECT id FROM mon .* FOR UPDATE$/)});
    assert.deepEqual(await ids(),[base]);
  } finally { gate.release(); }
  const x=expect(await first.promise,200);
  assert.equal(x.inserted,1);
  expect(await second.promise,200);
  assert.deepEqual(await ids(),[two.id]);
  record({type:'assignment-oracle',oldPreservedOnFault:true,combinedWrite:false,finalSize:1});
});

caseTest('05.05-PG01', 'C14 zero price, stock-only and latest branch config used by quote', async ({f})=>{
  const {a,b,owner,customer,food}=await seed(f);
  const url='/mon/'+food.dish.id+'/chi-nhanh/';
  await send('PUT',url+a.branch.id,{gia_co_ban:0},a.manager,403,'FORBIDDEN');
  await send('PATCH',url+a.branch.id+'/het-hang',{het_hang:true},a.manager);
  const cfg=await send('PUT',url+a.branch.id,{gia_co_ban:0},owner);
  assert.deepEqual([cfg.gia_co_ban,cfg.het_hang],[0,true]);
  await send('POST','/don-hang/tam-tinh',cart(a.board.id,food),null,400,'MON_HET_HANG');
  await send('PATCH',url+b.branch.id+'/het-hang',{het_hang:false},owner,404,'NOT_FOUND');
  await send('PATCH',url+b.branch.id+'/het-hang',{het_hang:false},a.manager,403,'FORBIDDEN');
  await send('PATCH',url+a.branch.id+'/het-hang',{het_hang:false},customer,403,'FORBIDDEN');
  await send('PATCH',url+a.branch.id+'/het-hang',{het_hang:false},owner);
  const quote=await send('POST','/don-hang/tam-tinh',cart(a.board.id,food));
  assert.equal(quote.thanh_tien,4600);
  assert.deepEqual(await rows('SELECT gia_co_ban::text,het_hang FROM mon_chi_nhanh WHERE mon_id=$1 AND chi_nhanh_id=$2',
    [food.dish.id,a.branch.id]),[{gia_co_ban:'0',het_hang:false}]);
});

caseTest('05.06-PG01', 'branch RBAC, duplicate race and patch without overwriting unrelated fields', async ({f,plans,record})=>{
  const {a,b,owner,customer}=await seed(f);
  const url=x=>'/chi-nhanh/'+x.branch.id+'/ban';
  const n='QA '+randomBytes(5).toString('hex');
  for(const x of [a,b]) {
    await planCreate(plans,'ban','SELECT id::text FROM ban WHERE chi_nhanh_id=$1 AND ten_ban=$2',[x.branch.id,n]);
  }
  const all=await send('GET',url(a),undefined,a.manager);
  assert.equal(all.length,1);
  await send('GET',url(b),undefined,a.manager,403,'FORBIDDEN');
  await send('POST',url(a),{ten_ban:n},customer,403,'FORBIDDEN');
  await send('POST',url(a),{ten_ban:'x'.repeat(31)},owner,400,'VALIDATION');
  const gate=http.gate(/^INSERT INTO ban /);
  const first=call('POST',url(a),{ten_ban:n,dang_dung:false},owner,gate.hook);
  let second;
  try{
    const held=await gate.reached();
    second=call('POST',url(a),{ten_ban:n},a.manager);
    record({type:'lock',...await http.observe(second,held,/^INSERT INTO ban /)});
  }finally{gate.release();}
  const x=expect(await first.promise,201);
  expect(await second.promise,409,'DU_LIEU_DA_TON_TAI');
  const other=await send('POST',url(b),{ten_ban:n},owner,201);
  assert.notEqual(other.id,x.id);
  const edited=await send('PATCH','/ban/'+x.id,{dang_dung:true,chi_nhanh_id:Number(b.branch.id)},a.manager);
  assert.deepEqual([edited.chi_nhanh_id,edited.ten_ban,edited.dang_dung],[Number(a.branch.id),n,true]);
  await send('PATCH','/ban/'+x.id,{dang_dung:false},b.manager,403,'FORBIDDEN');
  await send('PATCH','/ban/0',{dang_dung:false},owner,400,'VALIDATION');
  await send('PATCH','/ban/'+missing,{dang_dung:false},owner,404,'NOT_FOUND');
});

caseTest('05.07-PG01', 'QR rotates, lookup reads flags and ordering enforces branch, table and shift', async ({f,record})=>{
  const {a,b,owner,customer,food,paused,activeNoShift}=await seed(f,async(c)=>{
    const add=async (on)=>{
      const branch=await f.add(c,'chi_nhanh',{ten:'QA '+randomBytes(6).toString('hex'),dia_chi:'QA',quan:'QA',dang_hoat_dong:on});
      const board=await f.add(c,'ban',{chi_nhanh_id:branch.id,ten_ban:'QA'});
      return {branch,board};
    };
    return {paused:await add(false),activeNoShift:await add(true)};
  });
  const qr=async board=>(await rows('SELECT ma_qr FROM ban WHERE id=$1',[board.id]))[0].ma_qr;
  const old=await qr(a.board);
  assert.ok(/^[0-9a-f]{32}$/.test(old));
  const resource='/ban/'+a.board.id;
  await send('POST',resource+'/doi-qr',undefined,b.manager,403,'FORBIDDEN');
  const rotated=await send('POST',resource+'/doi-qr',undefined,a.manager);
  assert.ok(/^[0-9a-f]{32}$/.test(rotated.ma_qr) && rotated.ma_qr!==old);
  await send('GET','/ban/'+old,undefined,null,400,'BAN_KHONG_HOP_LE');
  await send('GET','/ban/'+randomUUID(),undefined,null,400,'BAN_KHONG_HOP_LE');
  const lookup=await send('GET','/ban/'+rotated.ma_qr.toUpperCase());
  assert.deepEqual([lookup.id,lookup.chi_nhanh_id,lookup.dang_dung,lookup.dang_hoat_dong,lookup.co_ca_mo],
    [Number(a.board.id),Number(a.branch.id),true,true,true]);
  assert.ok((await send('GET','/menu?chi_nhanh_id='+lookup.chi_nhanh_id)).nhom.flatMap(n=>n.mon).some(m=>String(m.id)===food.dish.id));
  const body=cart(lookup.id,{...food},{phuong_thuc_tt:'TIEN_MAT',ma_client:randomUUID(),gia:1});
  body.mon[0].gia=1;
  const quote=await send('POST','/don-hang/tam-tinh',body);
  const oracle=(await rows('SELECT (m.gia_co_ban+tc.phu_thu+t.gia)*2 AS expected FROM mon_chi_nhanh m,tuy_chon tc,topping t '+
    'WHERE m.mon_id=$1 AND m.chi_nhanh_id=$2 AND tc.id=$3 AND t.id=$4',
  [food.dish.id,a.branch.id,food.choice.id,food.topping.id]))[0];
  assert.equal(quote.thanh_tien,Number(oracle.expected));
  await f.planHttpCreate(body.ma_client,{chi_nhanh_id:a.branch.id,ban_id:a.board.id,ca_lam_id:a.shift.id,khach_id:customer.id,ma_giam_gia_id:null});
  const placed=await send('POST','/don-hang',body,customer,201);
  assert.equal(placed.thanh_tien,quote.thanh_tien);
  assert.equal((await send('POST','/don-hang',body,customer)).id,placed.id);
  const persisted=(await rows('SELECT ban_id::text,chi_nhanh_id::text,thanh_tien::text FROM don_hang WHERE id=$1',[placed.id]))[0];
  assert.deepEqual(persisted,{ban_id:a.board.id,chi_nhanh_id:a.branch.id,thanh_tien:String(quote.thanh_tien)});
  await send('PATCH',resource,{dang_dung:false},owner);
  assert.equal((await send('GET','/ban/'+rotated.ma_qr)).dang_dung,false);
  const denies=[
    [a,400,'BAN_KHONG_HOP_LE'],
    [paused,409,'CHI_NHANH_TAM_NGHI'],
    [activeNoShift,409,'CHUA_MO_CA'],
  ];
  for (const [location,status,code] of denies){
    const uuid=randomUUID();
    await f.planHttpCreate(uuid,{chi_nhanh_id:location.branch.id,ban_id:location.board.id,
      ca_lam_id:location.shift?.id ?? null,khach_id:customer.id,ma_giam_gia_id:null});
    await send('POST','/don-hang',cart(location.board.id,food,{phuong_thuc_tt:'TIEN_MAT',ma_client:uuid}),
      customer,status,code);
  }
  await send('POST','/don-hang/tam-tinh',cart(a.board.id,food),null,400,'BAN_KHONG_HOP_LE');
  assert.deepEqual((({dang_hoat_dong,co_ca_mo})=>[dang_hoat_dong,co_ca_mo])(await send('GET','/ban/'+await qr(paused.board))),[false,false]);
  record({type:'qr-order-oracle',price:quote.thanh_tien,replaySameIdentity:true,rotated:true,blockedOrdering:3});
});

caseTest('05.08-PG01', 'authorization refresh rejects an in-flight write after authorized scope or lock changes', async ({f,record})=>{
  const {a,b,owner,food,staff,order}=await seed(f,async(c,x)=>({
    staff:await f.person(c,'QUAN_LY',x.a.branch.id),order:await f.order(c,x.a),
  }));
  const writes=[
    ['/don-hang/'+order.id+'/trang-thai',{trang_thai:'DANG_PHA'}],
    ['/mon/'+food.dish.id+'/chi-nhanh/'+a.branch.id+'/het-hang',{het_hang:true}],
    ['/ban/'+a.board.id,{dang_dung:false}],
  ];
  for(const [path,body] of writes){
    const barrier=http.gate(/^SELECT .* FROM nguoi_dung WHERE id = \$1$/);
    const req=call('PATCH',path,body,staff,barrier.hook);
    try{
      await barrier.reached();
      const moved=await db.tester.query('UPDATE nguoi_dung SET chi_nhanh_id=$1 WHERE id=$2 AND chi_nhanh_id=$3',
        [b.branch.id,staff.id,a.branch.id]);
      assert.equal(moved.rowCount,1);
    }finally{barrier.release();}
    expect(await req.promise,403,'FORBIDDEN');
    assert.ok(!req.trace.some(t=>/^UPDATE (don_hang|mon_chi_nhanh|ban) /.test(t.sql)));
    await db.tester.query('UPDATE nguoi_dung SET chi_nhanh_id=$1 WHERE id=$2 AND chi_nhanh_id=$3',
      [a.branch.id,staff.id,b.branch.id]);
  }
  const gate=http.gate(/^SELECT .* FROM nguoi_dung WHERE id = \$1$/);
  const req=call('PATCH',writes[0][0],writes[0][1],staff,gate.hook);
  try{
    await gate.reached();
    assert.equal((await db.tester.query('UPDATE nguoi_dung SET bi_khoa=true WHERE id=$1',[staff.id])).rowCount,1);
  }finally{gate.release();}
  expect(await req.promise,403,'TAI_KHOAN_BI_KHOA');
  assert.deepEqual(await rows('SELECT trang_thai FROM don_hang WHERE id=$1',[order.id]),[{trang_thai:'CHO_PHA'}]);
  assert.deepEqual(await rows('SELECT 1 FROM don_hang_log WHERE don_hang_id=$1',[order.id]),[]);
  assert.deepEqual(await rows('SELECT dang_dung FROM ban WHERE id=$1',[a.board.id]),[{dang_dung:true}]);
  await send('PATCH',writes[0][0],writes[0][1],owner);
  record({type:'authorization-oracle',scopeDenials:3,lockDenials:1,statusAndLogVerified:true});
});
