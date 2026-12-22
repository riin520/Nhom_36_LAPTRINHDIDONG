const express = require('express');
const cors = require('cors');
const AppError = require('./utils/AppError');
const { errorHandler } = require('./middleware/errorHandler');
const caLam = require('./routes/caLam');
const orders = require('./routes/orders');
const auth = require('./routes/auth');

const app = express();

app.use(cors());
app.use('/api/ma-giam-gia', require('./routes/vouchers'));
app.use('/api/nguoi-dung', require('./routes/employees'));
app.use('/api', require('./routes/products').branchWrites);
app.use('/api', require('./routes/products'));
app.use('/api', require('./routes/boards'));
app.use('/api/ca-lam', caLam.routeMoCa);
app.use('/api/don-hang', orders.routeDatMon);
app.use('/api/don-hang', orders.routeHuyCongKhai);
app.use('/api/don-hang', orders.routeTrangThai);
app.use('/api/auth', auth.routeDoiMatKhau);
app.use(express.json());

app.use('/health', require('./routes/health'));

app.use('/api/auth', auth);
app.use('/api/menu', require('./routes/menu'));
app.use('/api/don-hang', orders);
app.use('/api/ca-lam', caLam);
app.use('/api/chi-nhanh', require('./routes/branches'));
app.use('/api', require('./routes/guest'));
app.use('/api/bao-cao', require('./routes/reports'));

// 404 thong nhat dang {error:{code,message}}.
app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Khong tim thay duong dan'));
});

app.use(errorHandler);

module.exports = app;
