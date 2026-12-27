import 'package:cafeclient/models/cart_model.dart';
import 'package:cafeclient/models/mon_model.dart';
import 'package:cafeclient/provider/table_provider.dart';
import 'package:cafeclient/screens/cart_screen.dart';
import 'package:cafeclient/state/auth_state.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('Card giỏ hàng định dạng đơn giá và thành tiền theo VNĐ', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final auth = await AuthState.khoiTao();
    final table = TableProvider();
    final cart = CartModel()
      ..themMonVaoGio(
        Mon.fromJson({'id': 1, 'ten': 'Cà phê', 'gia': 40000}),
        2,
      );
    addTearDown(auth.dispose);
    addTearDown(table.dispose);
    addTearDown(cart.dispose);

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider.value(value: auth),
          ChangeNotifierProvider.value(value: table),
        ],
        child: MaterialApp(
          home: Scaffold(
            body: CartBody(
              cartModel: cart,
              scaffoldKey: GlobalKey<ScaffoldMessengerState>(),
            ),
          ),
        ),
      ),
    );

    expect(find.text('Đơn giá: 40.000 đ'), findsOneWidget);
    expect(find.text('Thành tiền: 80.000 đ'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
