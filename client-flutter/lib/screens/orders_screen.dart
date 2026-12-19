import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/auth_state.dart';
import 'lich_su_don_screen.dart';
import 'order_track_screen.dart';

/// Tab "Don cua toi".
/// Guest theo doi don bang UUID, thanh vien xem danh sach don bang JWT.
class OrdersScreen extends StatelessWidget {
  const OrdersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthState>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Đơn của tôi'),
        automaticallyImplyLeading: false,
      ),
      body: _buildNoiDung(context, auth),
    );
  }

  Widget _buildNoiDung(BuildContext context, AuthState auth) {
    // Khach vang lai: theo doi don bang ma_client UUID.
    if (!auth.daDangNhap) {
      return const DonCuaToiScreen();
    }

    // Chi tai khoan KHACH duoc xem don hang cua khach.
    if (auth.laKhach) {
      return const LichSuDonBody();
    }

    return const Center(
      child: Padding(
        padding: EdgeInsets.all(24),
        child: Text(
          'Tài khoản này không có quyền xem đơn hàng khách.',
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}
