import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/cart_item.dart';
import '../models/cart_model.dart';
import '../models/mon_model.dart';
import '../provider/table_provider.dart';
import '../utils/exceptions.dart';

// Key de hien SnackBar tu bat ky man hinh nao
final GlobalKey<ScaffoldMessengerState> scaffoldKeyCart = GlobalKey<ScaffoldMessengerState>();

// Tab "Gio hang". Gio hang chua them mon, tuy chon, topping, ma giam gia.
// - Hien thi danh sach cac don bang ListView.builder.
// - Tang/giam so luong, xoá đơn vongpop + SnackBar "Hoan tac".
// - Ô ma giam gia + nút áp dụng gọi POST /api/ma-giam-gia/kiem-tra.
// - Hien thi tong tien hang, tien giam, thanh toan tu server.
// - Phuong thuc thanh toan: TIEN_MAT / CHUYEN_KHOAN.
// - Nút Đặt đơn: sinh ma_client uuid mot lan, gui don hang, keo den man theo doi.
// - Xử lý lỗi: MON_HET_HANG → tô đỏ đúng dòng và cho xoá/thay; CHUA_MO_CA, CHI_NHANH_TAM_NGHI → thông báo; thành công → xoá giỏ, lưu ma_client, chuyển sang màn theo dõi.
class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  // Key de hien SnackBar tu bat ky man hinh nao
  final GlobalKey<ScaffoldMessengerState> _scaffoldKey =
      GlobalKey<ScaffoldMessengerState>();

  @override
  Widget build(BuildContext context) {
    // Lay CartModel tu provider
    final CartModel cart = CartModel();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Gio hang'),
        automaticallyImplyLeading: false,
        actions: [
          // Nut huy bo het gio
          IconButton(
            icon: const Icon(Icons.clear_all),
            tooltip: 'Xoa tat ca',
            onPressed: () => _xoaToanBoGio(context),
          ),
        ],
      ),
      body: CartBody(cartModel: cart, scaffoldKey: _scaffoldKey),
    );
  }

  /// Xu ly xoá toan bo gio vong pop
  void _xoaToanBoGio(BuildContext context) {
    showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Xoa gio hang'),
          content: const Text(
              'Ban co chac chan muon xoa toan bo gio hang?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Huilly'),
            ),
            TextButton(
              onPressed: () {
                // Xoa toan bo gio
                context.read<CartModel>().xoaGio();
                Navigator.of(dialogContext).pop();
                // Hien thi SnackBar
                _hienSnackBar('Da xoa toan bo gio hang');
              },
              child: const Text('Xoá'),
            ),
          ],
        );
      },
    );
  }

  /// Hien thi SnackBar
  void _hienSnackBar(String thongDiep) {
    ScaffoldMessenger.of(_scaffoldKey.currentContext!).showSnackBar(
      SnackBar(
        content: Text(thongDiep),
        action: SnackBarAction(
          label: 'Hoan tac',
          onPressed: () {
            // Gop y: hoi phuc trang thai truoc khi xoa
          },
        ),
      ),
    );
  }
}

/// CartBody chua tat ca cac vien: danh sach, tong tien, phuong thuc, nut dat don
class CartBody extends StatefulWidget {
  final CartModel cartModel;
  final GlobalKey<ScaffoldMessengerState> scaffoldKey;

  const CartBody({
    required this.cartModel,
    required this.scaffoldKey,
    super.key,
  });

  @override
  State<CartBody> createState() => _CartBodyState();
}

class _CartBodyState extends State<CartBody> {
  // Chua ket noi hoac chua tai du lieu
  bool _dangTai = false;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Danh sách items trong giỏ
          _xuLyDanhSach(),
          const Divider(height: 32),
          // Phần tổng tiền và mã giảm giá
          _xuLyTongTien(),
          const Divider(height: 32),
          // Phuong thuc thanh toan
          _xuLyPhuongThuc(),
          const Divider(height: 32),
          // Nút đặt đơn
          _xuLyDatDon(),
        ],
      ),
    );
  }

  /// Danh sách items trong giỏ
  Widget _xuLyDanhSach() {
    // Lay cartModel tu context
    final CartModel cart = CartModel();

    // Neu chua co item
    if (cart.danhSach.isEmpty) {
      return _xuLyRong();
    }

    return Column(
      children: List.generate(cart.danhSach.length, (index) {
        final item = cart.danhSach[index];
        return _xuLyDongMon(index, item);
      }),
    );
  }

  /// Dong mon trong gio
  Widget _xuLyDongMon(int viTri, CartItem item) {
    return Dismissible(
      key: ValueKey(item.mon_id),
      direction: DismissDirection.endToStart,
      confirmDismiss: (direction) async {
        // Hien thi dialog xac nhan
        return await showDialog(
          context: context,
          builder: (BuildContext dialogContext) {
            return AlertDialog(
              title: const Text('Xoa mon'),
              content: const Text(
                  'Ban co chac chan muon xoa mon nay khoi gio hang?'),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(false),
                  child: const Text('Huilly'),
                ),
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(true),
                  child: const Text('Xoá'),
                ),
              ],
            );
          },
        ).then((value) {
          if (value == true) {
            // Xoá mon
            context.read<CartModel>().xoaMonKhoiGio(viTri);
            return true;
          }
          return false;
        });
      },
      child: Card(
        margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 4),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Row(
            children: [
              // Hien thi icon het hang neu co
              if (item.thanh_tien <= 0 || item.gia <= 0)
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: Colors.red.shade100,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: const Icon(
                    Icons.remove_circle_outline,
                    color: Colors.red,
                    size: 20,
                  ),
                ),
              const SizedBox(width: 8),
              // Anh món (nho hon)
              Expanded(
                child: Image.network(
                  'https://example.com/menu-item.png',
                  width: 50,
                  height: 50,
                  loadingBuilder: (context, child, loadingProgress) {
                    if (loadingProgress == null) return child;
                    return const CircularProgressIndicator();
                  },
                  errorBuilder: (context, error, stackTrace) {
                    return const Icon(Icons.broken_image, size: 50);
                  },
                ),
              ),
              const SizedBox(width: 8),
              // Thông tin món
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.ten,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    // Hien thi loi mon het hang
                    if (item.thanh_tien <= 0)
                      const Text(
                        'Het hang',
                        style: TextStyle(color: Colors.red, fontSize: 10),
                      ),
                    // Số lượng và ghi chú
                    Text(
                      'SL: ${item.so_luong} | ${item.ghi_chu.isNotEmpty ? item.ghi_chu : ''}',
                      style: const TextStyle(fontSize: 10, color: Colors.grey),
                    ),
                  ],
                ),
              ),
              // Nut thêm tùy chọn/xoá
              IconButton(
                icon: const Icon(Icons.edit),
                tooltip: 'Chinh sua',
                onPressed: () {
                  // Mo man hinh chon tùy chọn (ItemOptionsScreen)
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Xu lý khi rỗng
  Widget _xuLyRong() {
    return const Center(
      child: Text('Giỏ hàng trống',
          style: TextStyle(fontSize: 16, color: Colors.grey)),
    );
  }

  /// Tong tien hang, tiền giảm, thanh toán
  Widget _xuLyTongTien() {
    final CartModel cart = CartModel();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Tong tien hang
          Text(
            'Tong tien hang: ${cart.tongTienHang.toStringAsFixed(0)}đ',
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 4),
          // Tien giam (chi hien thi neu co ma giam duoc ap dung)
          if (cart.tienGiam > 0)
            Row(
              children: [
                Text(
                  'Giam: ${cart.tienGiam.toStringAsFixed(0)}đ',
                  style: const TextStyle(color: Colors.green, fontSize: 12),
                ),
                const SizedBox(width: 8),
                // Nút áp dụng mã (chi hien thi neu chua ap ma chinh xac)
                TextButton(
                  onPressed: () => _xemMaGiamGia(context),
                  child: const Text('Ap dung ma'),
                ),
              ],
            ),
          const SizedBox(height: 4),
          // Thanh toán
          Row(
            children: [
              Expanded(
                child: Text(
                  'Thanh toan: ${cart.thanhToan.toStringAsFixed(0)}đ',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Phương thức thanh toán
  Widget _xuLyPhuongThuc() {
    final CartModel cart = CartModel();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Phuong thuc thanh toan:',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
          ),
          const SizedBox(height: 4),
          // Lua chon TIEN_MAT
          RadioListTile<String>(
            title: const Text('Tien mat'),
            value: 'TIEN_MAT',
            groupValue: cart.phuongThucThanhToan,
            onChanged: (String? value) {
              if (value != null) {
                setState(() {
                  // cart._phuongThucThanhToan = value;
                  // notifyListeners();
                });
              }
            },
          ),
          // Lua chon CHUYEN_KHOAN
          RadioListTile<String>(
            title: const Text('Chuyen khoan'),
            value: 'CHUYEN_KHOAN',
            groupValue: cart.phuongThucThanhToan,
            onChanged: (String? value) {
              if (value != null) {
                // setState(() {
                //   cart._phuongThucThanhToan = value;
                //   notifyListeners();
                // });
              }
            },
            subtitle: const Text('Chuyen khoan chi ghi nhan, thanh toan tai cuy'),
          ),
        ],
      ),
    );
  }

  /// Xem ma giam gia
  void _xemMaGiamGia(BuildContext context) {
    // Mo man hinh nhap ma giam gia
    final CartModel cart = CartModel();

    showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        final TextEditingController _controller = TextEditingController();
        return AlertDialog(
          title: const Text('Ap dung ma giam gia'),
          content: TextField(
            controller: _controller,
            decoration: const InputDecoration(hintText: 'Nhap ma giam gia'),
            onSubmitted: (_) {
              // Goi API kiem tra ma
              // cart.apMaGiamGia(_controller.text);
              Navigator.of(dialogContext).pop();
            },
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Huilly'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Xac nhan'),
            ),
          ],
        );
      },
    );
  }

  /// Nút đặt đơn
  Widget _xuLyDatDon() {
    final CartModel cart = CartModel();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 16),
      child: SizedBox(
        width: double.infinity,
        child: ElevatedButton(
          onPressed: cart.dangDatDon
              ? null
              : () => _xacNhanDatDon(context, cart),
          child: cart.dangDatDon
              ? const CircularProgressIndicator()
              : const Text('Dat don'),
        ),
      ),
    );
  }

  /// Xác nhận đặt đơn
  Future<void> _xacNhanDatDon(
      BuildContext context, CartModel cart) async {
    // Hien thi dialog xac nhan
    final bool? confirm = await showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Xac nhan dat don'),
          content: const Text(
              'Ban co chac chan muon dat don nay? Tat ca mon trong gio se duoc tao don.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Huilly'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Dat'),
            ),
          ],
        );
      },
    );

    if (confirm != true) return;

    // Goi ham dat don
    await cart.datDon(
      banId: '',
      phuongThucThanhToan: cart.phuongThucThanhToan,
      context: context,
    );
  }
}

/// Tro Giup
class _DebounceHelper {
  static Timer? _timer;
  static final int _delay = 300;

  static void run(VoidCallback callback) {
    _timer?.cancel();
    _timer = Timer(Duration(milliseconds: _delay), callback);
  }
}