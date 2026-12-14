import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'models/cart_model.dart';
import 'screens/home_screen.dart';
import 'state/auth_state.dart';
import 'provider/table_provider.dart';

/// Key de hien SnackBar "Phien het han" tu bat ky man hinh nao khi API tra 401.
final GlobalKey<ScaffoldMessengerState> messengerKey =
    GlobalKey<ScaffoldMessengerState>();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Doc token tu shared_preferences truoc khi ve UI de khong nhay man hinh.
  final authState = await AuthState.khoiTao();

  // 401 o bat ky API nao -> xoa token (AuthState lo) + thong bao + ve chua dang nhap.
  authState.khiPhienHetHan = () {
    final messenger = messengerKey.currentState;
    if (messenger == null) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        const SnackBar(
          content: Text('Phiên hết hạn'),
          behavior: SnackBarBehavior.floating,
        ),
      );
  };

  runApp(CafeN36App(authState: authState));
}

class CafeN36App extends StatelessWidget {
  const CafeN36App({super.key, required this.authState});

  final AuthState authState;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider<AuthState>.value(value: authState),

        // TableProvider phục vụ chức năng QR Scanner.
        ChangeNotifierProvider(create: (_) => TableProvider()),

        // CartModel dùng chung cho toàn bộ ứng dụng.
        ChangeNotifierProvider(create: (_) => CartModel()),
      ],
      child: MaterialApp(
        title: 'Cafe N36',
        debugShowCheckedModeBanner: false,
        scaffoldMessengerKey: messengerKey,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF6F4E37),
          ),
          inputDecorationTheme: const InputDecorationTheme(
            border: OutlineInputBorder(),
          ),
        ),
        home: const HomeScreen(),
      ),
    );
  }
}
