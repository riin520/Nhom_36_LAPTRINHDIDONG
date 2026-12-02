import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/auth_state.dart';
import 'lich_su_don_screen.dart';
import 'login_screen.dart';

/// Tab "Don cua toi". Khach vang lai chua dang nhap thi moi dang nhap.
class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  /// Tang moi lan dang nhap de LichSuDonBody tao lai Future.
  int _khoaTaiLai = 0;

  Future<void> _dangNhap() async {
    final thanhCong = await LoginScreen.mo(context);
    if (!mounted || thanhCong != true) return;
    setState(() => _khoaTaiLai++);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthState>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Đơn của tôi'),
        automaticallyImplyLeading: false,
      ),
      body: auth.daDangNhap
          ? LichSuDonBody(key: ValueKey(_khoaTaiLai))
          : Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.receipt_long,
                      size: 64,
                      color: Theme.of(context).colorScheme.primary,
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'Đăng nhập để xem đơn của bạn',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: _dangNhap,
                      child: const Text('Đăng nhập'),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
