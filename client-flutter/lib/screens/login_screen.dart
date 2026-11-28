import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../state/auth_state.dart';
import '../utils/exceptions.dart';
import '../utils/validators.dart';
import 'register_screen.dart';

/// Man hinh dang nhap.
///
/// Tra ket qua ve man goi: `true` neu dang nhap thanh cong
/// (`await Navigator.push<bool>(...)`), `null` neu nguoi dung bam back.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  /// Mo man hinh dang nhap va cho ket qua. Dung o Tab Tai khoan va cac man khac.
  static Future<bool?> mo(BuildContext context) {
    return Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _sdtController = TextEditingController();
  final _matKhauController = TextEditingController();

  bool _dangGui = false;
  bool _hienMatKhau = false;
  String? _loi;

  @override
  void initState() {
    super.initState();
    // Bam nut chi duoc bat khi du lieu hop le -> can ve lai khi text doi.
    _sdtController.addListener(_veLai);
    _matKhauController.addListener(_veLai);
  }

  void _veLai() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _sdtController.dispose();
    _matKhauController.dispose();
    super.dispose();
  }

  bool get _hopLe =>
      kiemTraSdt(_sdtController.text) == null &&
      kiemTraMatKhau(_matKhauController.text) == null;

  Future<void> _gui() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _dangGui = true;
      _loi = null;
    });

    try {
      await context.read<AuthState>().dangNhap(
        _sdtController.text.trim(),
        _matKhauController.text,
      );
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } on ApiLoiException catch (loi) {
      if (!mounted) return;
      setState(() => _loi = thongDiepLoi(loi));
    } on MangLoiException catch (loi) {
      if (!mounted) return;
      setState(() => _loi = loi.message);
    } on FormatException {
      if (!mounted) return;
      setState(() => _loi = 'Máy chủ trả dữ liệu không hợp lệ. Vui lòng thử lại.');
    } finally {
      if (mounted) setState(() => _dangGui = false);
    }
  }

  Future<void> _moDangKy() async {
    final daDangNhap = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const RegisterScreen()),
    );
    if (!mounted) return;
    if (daDangNhap == true) Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final coTheGui = _hopLe && !_dangGui;

    return Scaffold(
      appBar: AppBar(title: const Text('Đăng nhập')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            autovalidateMode: AutovalidateMode.onUserInteraction,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 12),
                Icon(
                  Icons.local_cafe,
                  size: 64,
                  color: Theme.of(context).colorScheme.primary,
                ),
                const SizedBox(height: 8),
                Text(
                  'Cafe N36',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                const SizedBox(height: 4),
                const Text(
                  'Đăng nhập để tích điểm và xem lịch sử đơn',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
                TextFormField(
                  controller: _sdtController,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  maxLength: 11,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: const InputDecoration(
                    labelText: 'Số điện thoại',
                    hintText: '0900000101',
                    prefixIcon: Icon(Icons.phone_android),
                    border: OutlineInputBorder(),
                    counterText: '',
                  ),
                  validator: kiemTraSdt,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _matKhauController,
                  obscureText: !_hienMatKhau,
                  textInputAction: TextInputAction.done,
                  onFieldSubmitted: (_) {
                    if (coTheGui) _gui();
                  },
                  decoration: InputDecoration(
                    labelText: 'Mật khẩu',
                    prefixIcon: const Icon(Icons.lock_outline),
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      tooltip: _hienMatKhau ? 'Ẩn mật khẩu' : 'Hiện mật khẩu',
                      icon: Icon(
                        _hienMatKhau ? Icons.visibility_off : Icons.visibility,
                      ),
                      onPressed: () =>
                          setState(() => _hienMatKhau = !_hienMatKhau),
                    ),
                  ),
                  validator: kiemTraMatKhau,
                ),
                if (_loi != null) ...[
                  const SizedBox(height: 16),
                  _HopThuongLoi(noiDung: _loi!),
                ],
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: coTheGui ? _gui : null,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(48),
                  ),
                  child: _dangGui
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Đăng nhập'),
                ),
                const SizedBox(height: 8),
                TextButton(
                  onPressed: _dangGui ? null : _moDangKy,
                  child: const Text('Chưa có tài khoản? Đăng ký'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _HopThuongLoi extends StatelessWidget {
  const _HopThuongLoi({required this.noiDung});

  final String noiDung;

  @override
  Widget build(BuildContext context) {
    final mau = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: mau.errorContainer,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline, color: mau.onErrorContainer),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              noiDung,
              style: TextStyle(color: mau.onErrorContainer),
            ),
          ),
        ],
      ),
    );
  }
}
