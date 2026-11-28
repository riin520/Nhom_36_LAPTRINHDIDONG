# API

Base URL: `http://localhost:3000` (dev) / Render URL (prod).

## Auth
- `POST /auth/dang-ky` body `{ho_ten, sdt, mat_khau, vai_tro?}` → 201 user
- `POST /auth/dang-nhap` body `{sdt, mat_khau}` → 200 `{token, user}`
- `GET /health` → 200 `{status, db}`

## Menu
- `GET /menu` (Bearer) → 200 list món

Tất cả lỗi trả `{error:{code,message}}` với HTTP status phù hợp.
