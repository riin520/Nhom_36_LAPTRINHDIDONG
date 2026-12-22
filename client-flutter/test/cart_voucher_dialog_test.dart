import 'dart:async';

import 'package:cafeclient/screens/cart_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Future<void> _moHopThoaiVaFocus(
  WidgetTester tester,
  Completer<String?> ketQua,
) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: Builder(
          builder: (context) => TextButton(
            onPressed: () async {
              ketQua.complete(await hienHopThoaiNhapMaGiamGia(context));
            },
            child: const Text('Áp dụng mã'),
          ),
        ),
      ),
    ),
  );

  await tester.tap(find.text('Áp dụng mã'));
  await tester.pumpAndSettle();
  await tester.tap(find.byType(TextField));
  await tester.pump();

  final editableText = tester.widget<EditableText>(find.byType(EditableText));
  expect(editableText.focusNode.hasFocus, isTrue);
}

void main() {
  testWidgets('Hủy khi ô voucher đang focus trả null và không lỗi', (
    tester,
  ) async {
    final ketQua = Completer<String?>();
    await _moHopThoaiVaFocus(tester, ketQua);

    await tester.tap(find.text('Hủy'));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.byType(AlertDialog), findsNothing);
    expect(ketQua.isCompleted, isTrue);
    expect(await ketQua.future, isNull);
  });

  testWidgets('Xác nhận trả đúng chuỗi voucher vừa sửa', (tester) async {
    final ketQua = Completer<String?>();
    await _moHopThoaiVaFocus(tester, ketQua);
    await tester.enterText(find.byType(TextField), 'MA-CU');
    await tester.enterText(find.byType(TextField), '  gIaM20K  ');

    await tester.tap(find.text('Xác nhận'));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.byType(AlertDialog), findsNothing);
    expect(ketQua.isCompleted, isTrue);
    expect(await ketQua.future, '  gIaM20K  ');
  });
}
