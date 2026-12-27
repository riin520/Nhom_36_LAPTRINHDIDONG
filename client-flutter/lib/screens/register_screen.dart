import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../state/auth_state.dart';
import '../utils/exceptions.dart';
import '../utils/validators.dart';

/// Man hinh dang ky tai khoan KHACH. Dang ky xong dang nhap luon roi tra `true`.
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _hoTenController = TextEditingController();
  final _sdtController = TextEditingController();
  final _emailController = TextEditingController();
  final _matKhauController = TextEditingController();

  bool _dangGui = false;
  bool _hienMatKhau = false;
  String? _loi;

  @override
  void initState() {
    super.initState();
    for (final c in [
      _hoTenController,
      _sdtController,
      _emailController,
      _matKhauController,
    ]) {
      c.addListener(_veLai);
    }
  }

  void _veLai() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _hoTenController.dispose();
    _sdtController.dispose();
    _emailController.dispose();
    _matKhauController.dispose();
    super.dispose();
  }

  bool get _hopLe =>
      kiemTraHoTen(_hoTenController.text) == null &&
      kiemTraSdt(_sdtController.text) == null &&
      kiemTraEmail(_emailController.text) == null &&
      kiemTraMatKhau(_matKhauController.text) == null;

  Future<void> _gui() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _dangGui = true;
      _loi = null;
    });

    try {
      await context.read<AuthState>().dangKy(
        hoTen: _hoTenController.text,
        sdt: _sdtController.text,
        matKhau: _matKhauController.text,
        email: _emailController.text,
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
      setState(
        () => _loi = 'Máy chủ trả dữ liệu không hợp lệ. Vui lòng thử lại.',
      );
    } finally {
      if (mounted) setState(() => _dangGui = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final coTheGui = _hopLe && !_dangGui;

    return Scaffold(
      appBar: AppBar(title: const Text('Đăng ký')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            autovalidateMode: AutovalidateMode.onUserInteraction,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Tạo tài khoản khách hàng để tích điểm mỗi khi mua hàng.',
                ),
                const SizedBox(height: 20),
                TextFormField(
                  controller: _hoTenController,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    labelText: 'Họ và tên',
                    prefixIcon: Icon(Icons.person_outline),
                    border: OutlineInputBorder(),
                  ),
                  validator: kiemTraHoTen,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _sdtController,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  maxLength: 11,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: const InputDecoration(
                    labelText: 'Số điện thoại',
                    hintText: 'Dùng số điện thoại để đăng nhập',
                    prefixIcon: Icon(Icons.phone_android),
                    border: OutlineInputBorder(),
                    counterText: '',
                  ),
                  validator: kiemTraSdt,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    labelText: 'Email (không bắt buộc)',
                    prefixIcon: Icon(Icons.mail_outline),
                    border: OutlineInputBorder(),
                  ),
                  validator: kiemTraEmail,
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
                    helperText: 'Ít nhất 6 ký tự',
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
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.errorContainer,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.error_outline,
                          color: Theme.of(context).colorScheme.onErrorContainer,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _loi!,
                            style: TextStyle(
                              color: Theme.of(context)
                                  .colorScheme
                                  .onErrorContainer,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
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
                      : const Text('Đăng ký'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
