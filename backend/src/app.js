const express = require('express');
const cors = require('cors');
const AppError = require('./utils/AppError');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/health', require('./routes/health'));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/don-hang', require('./routes/orders'));
app.use('/api/ma-giam-gia', require('./routes/vouchers'));
app.use('/api/ca-lam', require('./routes/caLam'));
app.use('/api/nguoi-dung', require('./routes/staff'));
// /api/chi-nhanh phai dung truoc router boards (boards co /chi-nhanh/:id/ban).
app.use('/api/chi-nhanh', require('./routes/branches'));
app.use('/api', require('./routes/products'));
app.use('/api', require('./routes/boards'));
app.use('/api', require('./routes/guest'));
app.use('/api/bao-cao', require('./routes/reports'));

// 404 thong nhat dang {error:{code,message}}.
app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Khong tim thay duong dan'));
});

app.use(errorHandler);

module.exports = app;
