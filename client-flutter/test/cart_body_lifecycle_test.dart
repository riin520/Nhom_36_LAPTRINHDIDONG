import 'package:cafeclient/models/cart_model.dart';
import 'package:cafeclient/provider/table_provider.dart';
import 'package:cafeclient/screens/cart_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

class _TableProviderTheoDoi extends TableProvider {
  int soLanDangKy = 0;
  int soLanGo = 0;

  bool get conListener => hasListeners;

  @override
  void addListener(VoidCallback listener) {
    super.addListener(listener);
    soLanDangKy++;
  }

  @override
  void removeListener(VoidCallback listener) {
    super.removeListener(listener);
    soLanGo++;
  }
}

void main() {
  testWidgets(
    'CartBody gỡ listener khi rời cây và chỉ đăng ký một khi tạo lại',
    (tester) async {
      final table = _TableProviderTheoDoi();
      final cart = CartModel();
      final scaffoldKey = GlobalKey<ScaffoldMessengerState>();
      addTearDown(cart.dispose);
      addTearDown(table.dispose);

      Future<void> hienGio({required bool hien}) async {
        // Chỉ CartBody đăng ký listener trên TableProvider trong fixture này.
        await tester.pumpWidget(
        InheritedProvider<TableProvider>.value(
            value: table,
            child: MaterialApp(
              home: Scaffold(
                body: hien
                    ? CartBody(cartModel: cart, scaffoldKey: scaffoldKey)
                    : const SizedBox.shrink(),
              ),
            ),
          ),
        );
      }

      await hienGio(hien: true);
      await hienGio(hien: true);
      expect(table.soLanDangKy, 1);
      expect(table.conListener, isTrue);

      await hienGio(hien: false);
      expect(tester.takeException(), isNull);
      expect(table.soLanGo, 1);
      expect(table.conListener, isFalse);

      final phienBanGio = cart.phienBanGio;
      table.capNhatCa(true);
      expect(cart.phienBanGio, phienBanGio);

      await hienGio(hien: true);
      expect(table.soLanDangKy, 2);
      expect(table.conListener, isTrue);
      table.capNhatCa(false);
      expect(cart.phienBanGio, phienBanGio + 1);

      await hienGio(hien: false);
      expect(tester.takeException(), isNull);
      expect(table.soLanGo, 2);
      expect(table.conListener, isFalse);
    },
  );
}
