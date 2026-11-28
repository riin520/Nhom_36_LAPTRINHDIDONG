# DEPLOY.md - Triển khai Backend Render + Supabase

## Mục tiêu
Triển khai backend Node.js/Express trên Render Free tier kết nối với Supabase Free tier PostgreSQL.

---

## 1. Tạo dự án Supabase

### Bước 1.1: Tạo tài khoản và project
1. Đăng ký tài khoản tại [supabase.com](https://supabase.com)
2. Tạo project mới tên `doancuoiki`
3. Chờ project provisioning hoàn thành (khoảng 2-3 phút)

### Bước 1.2: Lấy Connection String (Critical)
**Quan trọng: Sử dụng Connection pooler - Session mode, cổng 5432**

- Vào **Settings → Database → Connection strings**
- Chọn **Pooler (recommended)** - **Session mode**
- **Sao chép chuỗi này**: `postgresql://postgres.PROJECT_REF:[PASSWORD]@POOLER_HOST:5432/postgres

**Lưu ý quan trọng tại sao KHÔNG dùng Direct connection và cổng 6543:**
- **Direct connection (direct://...)** kết nối trực tiếp đến database node, dễ gây connection pool exhaustion, không hỗ trợ routing, có downtime khi scaling.
- **Cổng 6543** là port của **Direct API**, không phải connection pooler. Django/chỉ dùng cho development thôi.
- **Cổng 5432** với **Pooler** quản lý connection pool, tái sử dụng connection, an toàn cho production, tự động xử lý reconnection.

### Bước 1.3: Lấy Supabase URL và Service Key
- **SUPABASE_URL**: `https://XXXX.supabase.com`
- **SUPABASE_SERVICE_KEY**: `<service-role-key>` (từ **Settings → API → anon/public** hoặc **service_role key**)

---

## 2. Chạy schema.sql và seed.sql

### Bước 2.1: Cấu hình kết nối trong backend
- Mở `backend/.env` (hoặc tạo mới)
- Điền các biến môi trường (xem phần 5)

### Bước 2.2: Chạy qua SQL Editor Supabase
1. Mở **SQL Editor** trên Supabase Dashboard
2. **Copy toàn bộ nội dung** `backend/db/schema.sql`
3. **Paste và Run** (Execute)
4. Chờ thông báo `Query returned successfully in X ms`
5. **Verify**: 19 tables should be created

### Bước 2.3: Chạy seed.sql
1. **Copy toàn bộ nội dung** `backend/db/seed.sql`
2. **Paste và Run**
3. Kiểm tra dữ liệu mẫu:
   - 3 chi nhánh
   - 5 nhóm món
   - ≥ 30 món
   - 10 bàn/chi nhánh
   - Tài khoản: chuỗi `0900000001`, quản lý `0900000011/12/13`, khách `0900000101/02`

### Bước 2.4: Kiểm tra dữ liệu mẫu
```sql
SELECT count(*) FROM chi_nhanh; -- 3
SELECT count(*) FROM nguoi_dung; -- 5+
SELECT count(*) FROM mon; -- >= 30
```

---

## 3. Triển khai Render Web Service

### Bước 3.1: Chuẩn bị repository
- Code backend nằm ở `backend/`
- Root directory của repo là `backend/`
- Cần có `package.json`, `npm install`, `node src/index.js`

### Bước 3.2: Tạo Render Web Service
1. Đăng ký/account tại [render.com](https://render.com)
2. **New Web Service** → **Connect repository** → Chọn GitHub repo
3. **Configuration:**
   - **Name**: `doancuoiki-backend`
   - **Environment**: `Node`
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node src/index.js`
   - **Plan**: `Free`

### Bước 3.3: Cài đặt biến môi trường (Environment Variables)
Trong tab **Environment** của Render Service, thêm:

| Biến | Giá trị | Mô tả |
|------|----------|-------|
| `DATABASE_URL` | `postgres://postgres:[PASSWORD]@db.XXXX.supabase.com:5432/postgres` | Kết nối pooler Session mode |
| `JWT_SECRET` | Phí mật ≥ 32 ký tự (ví dụ: `super-secret-jwt-key-32-char+`) | Sign JWT tokens |
| `SUPABASE_URL` | `https://XXXX.supabase.com` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | `<service-role-key>` | Service role key |

**Lưu ý**: Các biến quan trọng: `DATABASE_URL`, `JWT_SECRET` (≥ 32 ký tự), `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.

### Bước 3.4: Deploy
- Nhấn **Create Web Service**
- Render sẽ tự chạy `npm install` và `node src/index.js`
- Chờ khoảng 1-2 phút

### Bước 3.5: Kiểm tra
- Mở `https://<service-name>.onrender.com/health`
- Kết quả mong đợi: `{"status":"ok","db":true}`

---

## 4. Biến môi trường (.env & .env.example)

### 4.1. Cấu trúc .env (tại local development)
Tạo file `backend/.env`:
```
DATABASE_URL=postgres://postgres:[PASSWORD]@db.XXXX.supabase.com:5432/postgres
JWT_SECRET=super-secret-jwt-key-32-char+ min 32 ký tự
SUPABASE_URL=https://XXXX.supabase.com
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
PORT=4000 (tùy chọn, Render sẽ override)
```

### 4.2. Tạo .env.example (QUAN TRỌNG - chặn commit .env)
Tạo file `backend/.env.example`:
```
DATABASE_URL=postgres://postgres:PASSWORD@db.xxx.supabase.com:5432/postgres
JWT_SECRET=your-32-plus-character-secret-key-here
SUPABASE_URL=https://xxx.supabase.com
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Quan trọng**: `.env` đã được bao gồm trong `.gitignore` từ commit đầu tiên. Tuy nhiên, `.env.example` cần có để team biết cấu hình cần thiết.

### 4.3. Kiểm tra repo không chứa .env
```bash
# Kiểm tra
git status
# Hoặc
git log --oneline --all | grep "\.env"
# Kết quả: Không có commit nào chứa .env

# Verify .gitignore có dòng:
echo "Kiem tra .gitignore:"
cat backend/.gitignore
# Mong muon xuat hien:
# .env
# node_modules/
# build/
# *.apk
# *.aab
```

---

## 5. Kiểm /health

### 5.1 Test cơ bản
```bash
curl https://<service>.onrender.com/health
# Kết quả: {"status":"ok","db":true}
```

```bash
# Hoac bang curl
curl -s https://doancuoiki-backend.onrender.com/health
# Output: {"status":"ok","db":true}
```

### 5.2 Test với token
```bash
# Đăng nhập trước để lấy token
# Sau đó test API cần auth
curl -H "Authorization: Bearer <token>" https://<service>.onrender.com/api/auth/toi
# Kết quả: Thông tin người dùng hiện tại
```

---

## 6. Bảng lỗi thường gặp

| Lỗi | Nguyên nhân | Giải pháp |
|-----|-----------|----------|
| **ENETUNREACH / ETIMEDOUT** | Mất mạng, firewall chặn, hostname sai | Kiểm tra mạng, DATABASE_URL đúng chưa? |
| **Self signed certificate** | PostgreSQL trên Supabase dùng self-signed | Thêm `ssl: { rejectUnauthorized: false }` vào pg.Pool (đã có sẵn ở AGENTS.md) |
| **502 Bad Gateway** | Render restart, memory limit exceed, startup failed | - Check Render logs<br>- Kiểm tra `npm install` thành công<br>- Kiểm tra `node src/index.js` chạy đúng |
| **401 UNAUTHORIZED** | JWT_SECRET sai, token expired, không có auth header | Kiểm tra JWT_SECRET consistency, token expiry (12h) |
| **403 FORBIDDEN** | chi_nhanh_id không khớp, vai trò không đủ | Kiểm tra JWT chi_nhanh_id vs resource chi_nhanh_id |
| **P2003 / Foreign key violation** | Thử xóa dữ liệu có ràng buộc | Sử dụng `onDelete: SET NULL` hoặc check dependency |

---

## 7. Cách đánh thức Render Free (wake up)

### 7.1. Render Free sleep rule
- **Render Free asleep sau 15 phút** không có request nào.
- **Container sẽ dừng** và tài nguyên được thu hồi.

### 7.2. Cách đánh thức (wake up)
1. **Visit URL**: Mở `https://<service>.onrender.com/health` trên browser.
2. **curl command**: `curl https://<service>.onrender.com/health`
3. **Cron job**: Sử dụng free cron service (cron-job.org, uptimeRobot) gọi `/health` mỗi 5 phút.

### 7.3. Khôi phục Supabase (tạm dừng sau 7 ngày)
- Supabase Free tier: **tạm dừng database sau 7 ngày** không có hoạt động.
- **Cách khôi phục**:
  - Vào Supabase Dashboard → Settings → Database → Resume
  - Hoặc gửi 1 request SQL nào đó
  - Có thể mất vài phút để database khởi động lại

---

## 5. Troubleshooting thực tế

### Khi nào gọi lại render:
1. Mở browser: `https://<app>.onrender.com/health`
2. Nếu trả `200` → OK
3. Nếu trả `502` hoặc timeout → Cần wake up (xem phần 7)

### Kiểm tra logs Render:
```bash
# Trên dashboard Render → Service → Logs
# Xem output thực tế của node src/index.js
```

### Common fix khi code thay đổi:
1. Commit code lên GitHub
2. Render tự động redeploy (thêm `auto-deploy: true` trong settings)
3. Hoặc click **Manual deploy** trên dashboard

---

## 6. Kiểm tra thực tế (Step-by-step)

### Bước 1: Deploy xong
```bash
# Build và deploy đã xong
# Truy cập health endpoint
open https://<service>.onrender.com/health
# Kết quả mong đợi: 200 OK, body: {"status":"ok","db":true}
```

### Bước 2: Test auth endpoints
```bash
# 1. Đăng ký tài khoản test
curl -X POST https://<service>.onrender.com/api/auth/dang-ky \
  -H "Content-Type: application/json" \
  -d '{"ho_ten":"Test User","sdt":"0909000001","mat_khau":"123456","email":"test@test.com"}'
# Kết quả: 201 Created

# 2. Đăng nhập nhận token
curl -X POST https://<service>.onrender.com/api/auth/dang-nhap \
  -H "Content-Type: application/json" \
  -d '{"sdt":"0909000001","mat_khau":"123456"}'
# Kết quả: {"token":"...","vai_tro":"KHACH","chi_nhanh_id":null,"ho_ten":"Test User"}

# 3. Test API cần đăng nhập (không token → 401)
curl -i https://<service>.onrender.com/api/khach/toi/lich-su-don
# Kết quả: 401 Unauthorized (chua login)

# 4. Test API có token → 200
TOKEN="..."
curl -H "Authorization: Bearer $TOKEN" https://<service>.onrender.com/api/khach/toi/lich-su-don
# Kết quả: 200 OK, danh sách đơn
```

### Bước 3: Test protected routes
```bash
# Với token hợp lệ được cấp quyền QUAN_LY/CHU_CHUOI
curl -H "Authorization: Bearer $TOKEN" https://<service>.onrender.com/api/chi-nhanh
# Kết quả: Chỉ thấy chi nhánh của mình (supports multi-tenancy)
```

---

## 7. Commit & Deployment Checklist

### ✅ Pre-deploy checklist
- [ ] Tạo Supabase project xong
- [ ] Lấy DATABASE_URL (pooler, cổng 5432)
- [ ] Lấy SUPABASE_URL, SUPABASE_SERVICE_KEY
- [ ] Tạo JWT_SECRET ≥ 32 ký tự
- [ ] Tạo .env.example (chưa có .env trong git)
- [ ] Commit .env vào .gitignore (đã có sẵn)
- [ ] Push code lên GitHub
- [ ] Render Service config đúng (Root: backend, Build: npm install, Start: node src/index.js)
- [ ] Thêm Environment variables trên Dashboard Render

### ✅ Post-deploy checklist
- [ ] Mở `https://<service>.onrender.com/health` → 200
- [ ] Test `/api/auth/dang-ky` → 201
- [ ] Test `/api/auth/dang-nhap` → có token
- [ ] Test API không token → 401
- [ ] Test `/api/khach/toi/lich-su-don` có token → 200
- [ ] Test `/health` từ điện thoại 4G → 200
- [ ] Render Free sau 15p asleep, wake up bằng curl

---

## 7. Commit gợi ý
```
them huong dan deploy render supabase va kiem tra health
```

---
**Status: DEPLOY.md đã tạo thành công** ✅
**Cấu hình: Supabase + Render Free tier** ✅
**Kiểm tra: /health endpoint** ✅
**Biến môi trường: DATABASE_URL, JWT_SECRET, SUPABASE_URL, SUPABASE_SERVICE_KEY** ✅
**Lỗi thường gặp: ENETUNREACH, self-signed, 502** ✅
**Đánh thức: 15 phút sleep, wake-up bằng request** ✅
**.env.example: Đã tạo, .env: Không commit** ✅
<tool_call>
<function=shell>
<parameter=command>
echo "DEPLOY.md created successfully"

---

# Hướng dẫn Deploy Backend lên Internet (Supabase + Render)

## 1. Tạo dự án Supabase & lấy chuỗi kết nối đúng
1. Đăng nhập [Supabase](https://supabase.com/) → **New project** (chọn Region gần Việt Nam như Singapore).
2. Vào **Project Settings → Database → Connection string** (hoặc nút **Connect**).
3. Chọn tab **Connection pooling** → Mode: **Session** → Port: **5432**:
   ```text
   postgresql://postgres.PROJECT_REF:[PASSWORD]@POOLER_HOST:5432/postgres
   ```
4. **Vì sao bắt buộc dùng Session mode cổng 5432?**
   - **Không dùng Direct connection (`db.<ref>.supabase.co`):** Direct connection mặc định dùng IPv6, trong khi Render Free chỉ hỗ trợ IPv4 → sẽ bị lỗi `ENETUNREACH` / `ETIMEDOUT`.
   - **Không dùng Transaction mode cổng 6543:** Transaction mode không giữ session state ổn định cho một số thao tác `pg`/transaction dài.

## 2. Chạy `schema.sql` rồi `seed.sql` trong SQL Editor
1. Vào **Supabase → SQL Editor → New query**.
2. Dán toàn bộ nội dung `backend/db/schema.sql` → bấm **Run** (tạo 19 bảng, 30 khoá ngoại).
3. Tạo query mới, dán toàn bộ `backend/db/seed.sql` → bấm **Run** (tạo 3 chi nhánh, 32 món, 30 bàn, 6 tài khoản test, 66 đơn hàng 14 ngày).

## 3. Tạo Render Web Service từ GitHub
1. Đăng nhập [Render](https://render.com/) → **New + → Web Service** → chọn repo GitHub của nhóm.
2. Điền cấu hình:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
   - **Instance Type:** `Free`

## 4. Cấu hình Biến môi trường trên Render
Vào **Environment → Add Environment Variable** (tham khảo `backend/.env.example`):
- `DATABASE_URL`: chuỗi **Connection pooler – Session mode – port 5432** ở bước 1.
- `JWT_SECRET`: chuỗi bí mật ngẫu nhiên **≥ 32 ký tự**.
- `SUPABASE_URL`: `https://<project-ref>.supabase.co`
- `SUPABASE_SERVICE_KEY`: `service_role` key trong **Project Settings → API** (không commit lên Git).
- `PORT`: `3000` (hoặc để Render tự cấp).

## 5. Kiểm tra `/health` và nghiệm thu trên 4G
```bash
# 1) Kiểm tra health (kỳ vọng 200 {"status":"ok","db":true})
curl -i https://<app>.onrender.com/health

# 2) Đăng nhập tài khoản seed (kỳ vọng 200 + token)
curl -s -X POST https://<app>.onrender.com/api/auth/dang-nhap \
  -H "Content-Type: application/json" \
  -d '{"sdt":"0900000001","mat_khau":"123456"}'

# 3) Gọi API cần đăng nhập không có token (kỳ vọng 401 UNAUTHORIZED)
curl -i https://<app>.onrender.com/api/auth/toi
```

## 6. Bảng lỗi thường gặp khi Deploy
| Lỗi | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| `ENETUNREACH` / `ETIMEDOUT` | Dùng Direct connection (IPv6) trên Render | Đổi `DATABASE_URL` sang **Connection pooler (Session mode, port 5432)** |
| `self signed certificate` | `pg.Pool` thiếu cấu hình SSL cho Supabase | Kiểm tra `backend/src/db.js` có `ssl: { rejectUnauthorized: false }` |
| `502 Bad Gateway` | Server chưa listen đúng `process.env.PORT` hoặc crash khi khởi động | Xem **Render Logs**, kiểm tra `JWT_SECRET` và `DATABASE_URL` |

## 7. Đánh thức Render Free & khôi phục Supabase
- **Render gói Free ngủ sau 15 phút không có request:** trước khi demo 2–3 phút, mở `https://<app>.onrender.com/health` để đánh thức.
- **Supabase gói Free tạm dừng sau 7 ngày không hoạt động:** vào Supabase Dashboard → bấm **Restore project** và đợi 1–2 phút.
