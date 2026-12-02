import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/auth_state.dart';
import '../utils/dinh_dang.dart';
import '../utils/exceptions.dart';
import 'lich_su_don_screen.dart';
import 'login_screen.dart';
import 'register_screen.dart';

/// Tab Tai khoan: chua dang nhap -> moi dang nhap/dang ky;
/// da dang nhap -> ho ten, diem, lich su don, dang xuat.
class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  bool _dangTaiThongTin = false;

  @override
  void initState() {
    super.initState();
    // Mo lai app khi da co token: lam moi thong tin + diem.
    WidgetsBinding.instance.addPostFrameCallback((_) => _lamMoi());
  }

  Future<void> _lamMoi() async {
    final auth = context.read<AuthState>();
    if (!auth.daDangNhap || _dangTaiThongTin) return;
    setState(() => _dangTaiThongTin = true);
    try {
      await auth.capNhatThongTin();
    } on PhienHetHanException {
      // AuthState da tu xoa token va man hinh chinh da hien SnackBar.
    } on MangLoiException {
      // Giu du lieu dang co, khong lam phien nguoi dung.
    } on ApiLoiException {
      // Bo qua: day chi la lam moi thong tin hien thi.
    } finally {
      if (mounted) setState(() => _dangTaiThongTin = false);
    }
  }

  Future<void> _dangNhap() async {
    final thanhCong = await LoginScreen.mo(context);
    if (!mounted || thanhCong != true) return;
    await _lamMoi();
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Đăng nhập thành công')));
  }

  Future<void> _dangKy() async {
    final thanhCong = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const RegisterScreen()),
    );
    if (!mounted || thanhCong != true) return;
    await _lamMoi();
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Đăng ký thành công')));
  }

  Future<void> _xacNhanDangXuat() async {
    final dongY = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Đăng xuất'),
        content: const Text('Bạn có chắc muốn đăng xuất khỏi tài khoản này?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Huỷ'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Đăng xuất'),
          ),
        ],
      ),
    );
    if (!mounted || dongY != true) return;

    await context.read<AuthState>().dangXuat();
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Đã đăng xuất')));
  }

  void _moLichSuDon() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const LichSuDonScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthState>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tài khoản'),
        automaticallyImplyLeading: false,
        actions: [
          if (auth.daDangNhap)
            IconButton(
              tooltip: 'Làm mới',
              onPressed: _dangTaiThongTin ? null : _lamMoi,
              icon: const Icon(Icons.refresh),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _lamMoi,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: auth.daDangNhap ? _daDangNhap(auth) : _chuaDangNhap(),
        ),
      ),
    );
  }

  List<Widget> _chuaDangNhap() {
    return [
      const SizedBox(height: 40),
      Icon(
        Icons.account_circle,
        size: 96,
        color: Theme.of(context).colorScheme.primary,
      ),
      const SizedBox(height: 12),
      Text(
        'Bạn chưa đăng nhập',
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.titleLarge,
      ),
      const SizedBox(height: 8),
      const Text(
        'Đăng nhập để tích điểm sau mỗi đơn và xem lại lịch sử đơn hàng.',
        textAlign: TextAlign.center,
      ),
      const SizedBox(height: 24),
      FilledButton(
        onPressed: _dangNhap,
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(48)),
        child: const Text('Đăng nhập'),
      ),
      const SizedBox(height: 12),
      OutlinedButton(
        onPressed: _dangKy,
        style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
        child: const Text('Đăng ký'),
      ),
    ];
  }

  List<Widget> _daDangNhap(AuthState auth) {
    final hoTen = auth.hoTen ?? 'Người dùng';
    final chuDau = hoTen.trim().isEmpty ? '?' : hoTen.trim()[0].toUpperCase();

    return [
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              CircleAvatar(
                radius: 28,
                child: Text(chuDau, style: const TextStyle(fontSize: 22)),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      hoTen,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    if ((auth.sdt ?? '').isNotEmpty) Text(auth.sdt!),
                    const SizedBox(height: 6),
                    Chip(
                      label: Text(nhanVaiTro(auth.vaiTro)),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 8),
      if (auth.laKhach)
        Card(
          child: ListTile(
            leading: const Icon(Icons.stars),
            title: const Text('Điểm tích luỹ'),
            subtitle: const Text('10.000đ = 1 điểm'),
            trailing: Text(
              '${auth.diemTichLuy}',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(color: Theme.of(context).colorScheme.primary),
            ),
          ),
        ),
      const SizedBox(height: 8),
      Card(
        child: Column(
          children: [
            ListTile(
              leading: const Icon(Icons.receipt_long),
              title: const Text('Lịch sử đơn'),
              subtitle: const Text('Xem các đơn đã đặt'),
              trailing: const Icon(Icons.chevron_right),
              onTap: _moLichSuDon,
            ),
            const Divider(height: 1),
            ListTile(
              leading: const Icon(Icons.logout),
              title: const Text('Đăng xuất'),
              onTap: _xacNhanDangXuat,
            ),
          ],
        ),
      ),
      if (_dangTaiThongTin)
        const Padding(
          padding: EdgeInsets.only(top: 16),
          child: LinearProgressIndicator(),
        ),
    ];
  }
}
