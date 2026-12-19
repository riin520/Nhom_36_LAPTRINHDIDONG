import 'package:flutter/material.dart';

import 'orders_screen.dart';
import 'account_screen.dart';
import 'cart_screen.dart';
import 'menu_screen.dart';

/// Khung 4 tab: Thuc don - Gio hang - Don cua toi - Tai khoan.
/// Tab Thuc don hien thi thong tin ban da quet (neu co) hoac nut Quet ma QR.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _chiSo = 0;
  int _ordersRefreshKey = 0;

  @override
  Widget build(BuildContext context) {
    // Danh sach 4 man hinh tab.
    final List<Widget> cacManHinh = [
      const MenuScreen(),
      const CartScreen(),
      OrdersScreen(key: ValueKey(_ordersRefreshKey)),
      const AccountScreen(),
    ];

    return Scaffold(
      body: IndexedStack(index: _chiSo, children: cacManHinh),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _chiSo,
        onDestinationSelected: (chiSo) {
          setState(() {
            if (chiSo == 2 && _chiSo != 2) {
              _ordersRefreshKey++;
            }

            _chiSo = chiSo;
          });
        },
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
