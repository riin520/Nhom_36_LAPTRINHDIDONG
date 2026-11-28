import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'account_screen.dart';
import 'cart_screen.dart';
import 'menu_screen.dart';
import 'order_track_screen.dart';
import '../provider/table_provider.dart';

/// Khung 4 tab: Thuc don - Gio hang - Don cua toi - Tai khoan.
/// Tab Thuc don hien thi thong tin ban da quet (neu co) hoac nut Quet ma QR.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _chiSo = 0;

  @override
  Widget build(BuildContext context) {
    // Lay TableProvider bang cach su dung Provider.of<T>.
    final provider = Provider.of<TableProvider>(context, listen: false);

    // Danh sach 4 man hinh tab.
    const List<Widget> _cacManHinh = [
      MenuScreen(),
      CartScreen(),
      const DonCuaToiScreen(),
      AccountScreen(),
    ];

    return Scaffold(
      body: IndexedStack(index: _chiSo, children: _cacManHinh),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _chiSo,
        onDestinationSelected: (chiSo) => setState(() => _chiSo = chiSo),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Thực đơn',
          ),
          NavigationDestination(
            icon: Icon(Icons.shopping_cart_outlined),
            selectedIcon: Icon(Icons.shopping_cart),
            label: 'Giỏ hàng',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long),
            label: 'Đơn của tôi',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Tài khoản',
          ),
        ],
      ),
    );
  }
}