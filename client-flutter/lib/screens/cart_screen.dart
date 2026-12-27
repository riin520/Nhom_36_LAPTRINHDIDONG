import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../utils/dinh_dang.dart';
import '../api/api_service.dart';
import '../utils/exceptions.dart';
import '../models/mon_model.dart';
import 'item_options_screen.dart';
import 'order_track_screen.dart';
import '../provider/table_provider.dart';
import '../state/auth_state.dart';
import '../models/cart_item.dart';
import '../models/cart_model.dart';

// Key de hien SnackBar tu bat ky man hinh nao
final GlobalKey<ScaffoldMessengerState> scaffoldKeyCart =
    GlobalKey<ScaffoldMessengerState>();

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
    final CartModel cart = context.watch<CartModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Giỏ hàng'),
        automaticallyImplyLeading: false,
        actions: [
          // Nut huy bo het gio
          IconButton(
            icon: const Icon(Icons.delete_outline),
            tooltip: 'Xóa giỏ hàng',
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
          title: const Text('Xóa giỏ hàng'),
          content: const Text('Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Hủy'),
            ),
            TextButton(
              onPressed: () {
                // Xoa toan bo gio
                context.read<CartModel>().xoaGio();
                Navigator.of(dialogContext).pop();
                // Hien thi SnackBar
                _hienSnackBar('Đã xóa toàn bộ giỏ hàng');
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

@visibleForTesting
Future<String?> hienHopThoaiNhapMaGiamGia(BuildContext context) {
  var maNhap = '';
  return showDialog<String>(
    context: context,
    builder: (dialogContext) {
      return AlertDialog(
        title: const Text('Áp dụng mã giảm giá'),
        content: TextField(
          onChanged: (value) => maNhap = value,
          decoration: const InputDecoration(hintText: 'Nhập mã giảm giá'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Hủy'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dialogContext, maNhap);
            },
            child: const Text('Xác nhận'),
          ),
        ],
      );
    },
  );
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
  late final TableProvider _tableProvider;
  int _phienBanDaGuiBaoGia = -1;
  bool _dangYeuCauBaoGia = false;
  String? _chiNhanhIdTheoDoi;

  @override
  void initState() {
    super.initState();

    _tableProvider = context.read<TableProvider>();
    _chiNhanhIdTheoDoi = _tableProvider.chiNhanhId;

    widget.cartModel.addListener(_onCartChanged);
    _tableProvider.addListener(_onTableChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _capNhatBaoGia();
      }
    });
  }

  @override
  void didUpdateWidget(covariant CartBody oldWidget) {
    super.didUpdateWidget(oldWidget);

    if (oldWidget.cartModel != widget.cartModel) {
      oldWidget.cartModel.removeListener(_onCartChanged);
      widget.cartModel.addListener(_onCartChanged);

      _phienBanDaGuiBaoGia = -1;

      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _capNhatBaoGia();
        }
      });
    }
  }

  @override
  void dispose() {
    widget.cartModel.removeListener(_onCartChanged);
    _tableProvider.removeListener(_onTableChanged);
    super.dispose();
  }

  void _onTableChanged() {
    if (!mounted) return;

    final table = context.read<TableProvider>();
    final chiNhanhMoi = table.chiNhanhId;
    final chiNhanhCu = _chiNhanhIdTheoDoi;

    // Chỉ xác định đổi chi nhánh khi đã có chi nhánh cũ
    // và chi nhánh mới hợp lệ.
    final doiChiNhanh =
        chiNhanhCu != null && chiNhanhMoi != null && chiNhanhCu != chiNhanhMoi;

    // Không ghi đè chi nhánh đang theo dõi khi thông tin bàn bị xóa.
    if (chiNhanhMoi != null) {
      _chiNhanhIdTheoDoi = chiNhanhMoi;
    }

    _phienBanDaGuiBaoGia = -1;
    widget.cartModel.voHieuHoaBaoGia();

    if (doiChiNhanh && widget.cartModel.danhSach.isNotEmpty) {
      widget.cartModel.xoaGio();

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Bạn đã chuyển sang chi nhánh khác. Giỏ hàng cũ đã được xóa.',
          ),
        ),
      );

      return;
    }

    _capNhatBaoGia();
  }

  void _onCartChanged() {
    if (!mounted) return;

    if (widget.cartModel.phienBanGio != _phienBanDaGuiBaoGia) {
      _capNhatBaoGia();
    }
  }

  Future<void> _capNhatBaoGia() async {
    if (!mounted || _dangYeuCauBaoGia) return;

    final cart = widget.cartModel;
    final phienBan = cart.phienBanGio;

    if (phienBan == _phienBanDaGuiBaoGia) return;

    if (cart.danhSach.isEmpty) {
      _phienBanDaGuiBaoGia = phienBan;
      return;
    }

    final tableProvider = context.read<TableProvider>();
    final auth = context.read<AuthState>();
    final messenger = ScaffoldMessenger.of(context);

    final banId = tableProvider.banId;

    if (banId == null || !tableProvider.daDatBan) {
      _phienBanDaGuiBaoGia = phienBan;
      return;
    }

    _phienBanDaGuiBaoGia = phienBan;
    _dangYeuCauBaoGia = true;

    try {
      final loi = await cart.taiBaoGia(api: auth.api, banId: banId);

      if (!mounted) return;

      // Không thông báo lỗi của báo giá cũ nếu giỏ đã thay đổi.
      if (phienBan == cart.phienBanGio && loi != null) {
        messenger.showSnackBar(
          SnackBar(content: Text(loi), backgroundColor: Colors.red),
        );
      }
    } catch (e) {
      if (!mounted) return;

      if (phienBan == cart.phienBanGio) {
        messenger.showSnackBar(
          SnackBar(
            content: Text('Không thể cập nhật báo giá: ${thongDiepLoi(e)}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      _dangYeuCauBaoGia = false;

      // Nếu giỏ thay đổi trong lúc chờ API, gửi báo giá mới.
      if (mounted && widget.cartModel.phienBanGio != _phienBanDaGuiBaoGia) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) {
            _capNhatBaoGia();
          }
        });
      }
    }
  }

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

  Future<void> _suaMon(CartItem item) async {
    final table = context.read<TableProvider>();
    final chiNhanhId = table.chiNhanhId;

    if (chiNhanhId == null || chiNhanhId.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng quét mã QR để tải thực đơn hiện tại.'),
        ),
      );
      return;
    }

    try {
      // Tải thực đơn mới nhất để tránh sử dụng giá cũ.
      final data = await ApiService().get(
        '/api/menu?chi_nhanh_id=${Uri.encodeQueryComponent(chiNhanhId)}',
      );

      if (!mounted) return;

      if (data is! Map || data['nhom'] is! List) {
        throw const FormatException('Dữ liệu thực đơn không hợp lệ.');
      }

      final rawNhom = data['nhom'] as List;

      final nhomMoi = rawNhom.map((nhom) {
        if (nhom is! Map || nhom['mon'] is! List) {
          throw const FormatException('Dữ liệu nhóm món không hợp lệ.');
        }

        return Map<String, dynamic>.from(nhom);
      }).toList();

      // Cập nhật menu dùng chung trong ứng dụng.
      table.capNhatMenu({'nhom': nhomMoi});

      Mon? monCanSua;

      for (final nhom in nhomMoi) {
        final danhSachMon = nhom['mon'] as List;

        for (final rawMon in danhSachMon) {
          if (rawMon is! Map) continue;

          final mon = Mon.fromJson(Map<String, dynamic>.from(rawMon));

          if (mon.id == item.mon_id) {
            monCanSua = mon;
            break;
          }
        }

        if (monCanSua != null) break;
      }

      if (monCanSua == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Món này không còn trong thực đơn của chi nhánh hiện tại.',
            ),
          ),
        );
        return;
      }

      if (monCanSua.hetHang) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Món hiện đã hết hàng, không thể chỉnh sửa.'),
          ),
        );
        return;
      }

      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => ItemOptionsScreen(mon: monCanSua!, itemCanSua: item),
        ),
      );
    } on ApiLoiException catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    } on MangLoiException catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Không thể tải thực đơn mới nhất. Vui lòng thử lại.'),
        ),
      );
    }
  }

  /// Danh sách items trong giỏ
  Widget _xuLyDanhSach() {
    // Lay cartModel tu context
    final CartModel cart = widget.cartModel;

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
      key: ValueKey(item.id),
      direction: DismissDirection.endToStart,
      confirmDismiss: (direction) async {
        final xacNhan = await showDialog<bool>(
          context: context,
          builder: (dialogContext) {
            return AlertDialog(
              title: const Text('Xóa món'),
              content: const Text(
                'Bạn có chắc chắn muốn xóa món này khỏi giỏ hàng?',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(false),
                  child: const Text('Hủy'),
                ),
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(true),
                  child: const Text('Xóa'),
                ),
              ],
            );
          },
        );

        if (xacNhan != true || !mounted) return false;

        final cart = context.read<CartModel>();
        final itemDaXoa = cart.xoaMonKhoiGio(viTri);

        if (itemDaXoa == null) return false;

        ScaffoldMessenger.of(context).hideCurrentSnackBar();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Đã xóa "${itemDaXoa.ten}" khỏi giỏ hàng.'),
            duration: const Duration(seconds: 5),
            action: SnackBarAction(
              label: 'HOÀN TÁC',
              onPressed: () {
                if (!mounted) return;

                context.read<CartModel>().khoiPhucMonVaoGio(itemDaXoa, viTri);
              },
            ),
          ),
        );

        return true;
      },
      child: Card(
        margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 4),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Hiển thị biểu tượng món ăn
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: Colors.orange.shade50,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(
                  Icons.restaurant,
                  size: 30,
                  color: Colors.orange.shade700,
                ),
              ),

              const SizedBox(width: 10),

              // Thông tin món
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.ten,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                      ),
                    ),

                    // Tùy chọn đã chọn
                    if (item.tuy_chon_ten.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 3),
                        child: Text(
                          'Tùy chọn: ${item.tuy_chon_ten.join(', ')}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                          ),
                        ),
                      ),

                    // Topping đã chọn
                    // Topping đã chọn
                    if (item.topping_chon.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          'Topping: ${item.topping_chon.map((t) => '${t.ten} ×${t.so_luong}').join(', ')}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                          ),
                        ),
                      )
                    else if (item.topping_ten.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          'Topping: ${item.topping_ten.join(', ')}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                          ),
                        ),
                      ),
                    // Ghi chú
                    if (item.ghi_chu.trim().isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          'Ghi chú: ${item.ghi_chu}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.blueGrey,
                          ),
                        ),
                      ),

                    // Số lượng
                    Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: Text(
                        'Số lượng: ${item.so_luong}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: Colors.grey,
                        ),
                      ),
                    ),

                    // Giá một món sau khi cộng phụ thu
                    Text(
                      'Đơn giá: ${dinhDangTien(item.donGia)}',
                      style: const TextStyle(fontSize: 12),
                    ),

                    // Thành tiền
                    Text(
                      'Thành tiền: ${dinhDangTien(item.thanh_tien)}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        color: Colors.deepOrange,
                      ),
                    ),

                    if (item.thanh_tien <= 0 || item.gia <= 0)
                      const Text(
                        'Hết hàng',
                        style: TextStyle(color: Colors.red, fontSize: 11),
                      ),
                  ],
                ),
              ),

              // Nút chỉnh sửa (sẽ triển khai sau)
              IconButton(
                icon: const Icon(Icons.edit),
                tooltip: 'Chỉnh sửa',
                onPressed: () => _suaMon(item),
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
      child: Text(
        'Giỏ hàng trống',
        style: TextStyle(fontSize: 16, color: Colors.grey),
      ),
    );
  }

  /// Tong tien hang, tiền giảm, thanh toán
  Widget _xuLyTongTien() {
    final CartModel cart = widget.cartModel;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Tiêu đề và nút đổi mã
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Mã giảm giá',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
              ),
              TextButton(
                onPressed: cart.dangTaiBaoGia
                    ? null
                    : () => _xemMaGiamGia(context),
                child: const Text('Đổi mã'),
              ),
            ],
          ),

          // Thẻ voucher
          if (cart.maGiamGia != null) ...[
            const SizedBox(height: 4),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: cart.maGiamGiaDangApDung
                      ? Colors.green.shade300
                      : Colors.grey.shade500,
                ),
              ),
              child: Row(
                children: [
                  // Icon vé giảm giá
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: Colors.orange.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.confirmation_num_outlined,
                      size: 27,
                      color: Colors.orange,
                    ),
                  ),
                  const SizedBox(width: 12),

                  // Thông tin voucher
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          cart.maGiamGia!,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Giảm ${dinhDangTien(cart.tienGiam)}',
                          style: const TextStyle(fontSize: 13),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          cart.maGiamGiaDangApDung
                              ? 'Đang áp dụng'
                              : 'Chưa áp dụng',
                          style: TextStyle(
                            fontSize: 12,
                            color: cart.maGiamGiaDangApDung
                                ? Colors.green
                                : Colors.grey,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Nút bật/tắt voucher
                  IconButton(
                    tooltip: cart.maGiamGiaDangApDung
                        ? 'Tạm ngừng áp dụng'
                        : 'Áp dụng mã',
                    onPressed: cart.dangTaiBaoGia
                        ? null
                        : () => _doiTrangThaiMaGiamGia(context),
                    icon: Icon(
                      cart.maGiamGiaDangApDung
                          ? Icons.check_circle
                          : Icons.radio_button_unchecked,
                      size: 27,
                      color: cart.maGiamGiaDangApDung
                          ? Colors.green
                          : Colors.grey,
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 16),

          // Tổng tiền hàng
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Tổng tiền hàng'),
              Text(dinhDangTien(cart.tongTienHang)),
            ],
          ),

          const SizedBox(height: 12),

          // Tiền giảm
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Giảm giá', style: TextStyle(color: Colors.green)),
              Text(
                '-${dinhDangTien(cart.tienGiam)}',
                style: const TextStyle(color: Colors.green),
              ),
            ],
          ),

          const Divider(height: 28),

          // Thành tiền
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Thanh toán',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              Text(
                dinhDangTien(cart.thanhToan),
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Phương thức thanh toán.
  Widget _xuLyPhuongThuc() {
    final CartModel cart = widget.cartModel;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Phương thức thanh toán:',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
          ),
          const SizedBox(height: 4),

          RadioGroup<String>(
            groupValue: cart.phuongThucThanhToan,
            onChanged: (String? value) {
              if (value != null) {
                cart.capNhatPhuongThucThanhToan(value);
              }
            },
            child: Column(
              children: [
                RadioListTile<String>(
                  title: const Text('Tiền mặt'),
                  value: 'TIEN_MAT',
                ),
                RadioListTile<String>(
                  title: const Text('Chuyển khoản'),
                  value: 'CHUYEN_KHOAN',
                  subtitle: const Text('Chuyển khoản, thanh toán tại quầy'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _doiTrangThaiMaGiamGia(BuildContext context) async {
    final messenger = ScaffoldMessenger.of(context);
    final tableProvider = context.read<TableProvider>();
    final auth = context.read<AuthState>();
    final cart = widget.cartModel;

    final banId = tableProvider.banId;

    if (banId == null || !tableProvider.daDatBan) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Thông tin bàn không hợp lệ hoặc ca chưa mở.'),
        ),
      );
      return;
    }

    final loi = await cart.doiTrangThaiMaGiamGia(api: auth.api, banId: banId);

    if (!mounted) return;

    messenger.showSnackBar(
      SnackBar(
        content: Text(
          loi ??
              (cart.maGiamGiaDangApDung
                  ? 'Đã áp dụng mã giảm giá.'
                  : 'Đã tạm ngừng áp dụng mã giảm giá.'),
        ),
        backgroundColor: loi == null ? Colors.green : Colors.red,
      ),
    );
  }

  /// Xem ma giam gia
  Future<void> _xemMaGiamGia(BuildContext context) async {
    final messenger = ScaffoldMessenger.of(context);
    final tableProvider = context.read<TableProvider>();
    final auth = context.read<AuthState>();
    final cartModel = widget.cartModel;
    final ma = await hienHopThoaiNhapMaGiamGia(context);

    if (!mounted || ma == null) return;

    final banId = tableProvider.banId;

    if (banId == null || !tableProvider.daDatBan) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Thông tin bàn không hợp lệ hoặc ca chưa mở.'),
        ),
      );
      return;
    }

    try {
      final loi = await cartModel.apDungMaGiamGia(
        api: auth.api,
        banId: banId,
        ma: ma,
      );

      if (!mounted) return;

      messenger.showSnackBar(
        SnackBar(
          content: Text(loi ?? 'Áp dụng mã giảm giá thành công.'),
          backgroundColor: loi == null ? Colors.green : Colors.red,
        ),
      );
    } catch (e) {
      if (!mounted) return;

      messenger.showSnackBar(
        SnackBar(
          content: Text('Không thể kiểm tra mã giảm giá: ${thongDiepLoi(e)}'),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  /// Nút đặt đơn
  Widget _xuLyDatDon() {
    final CartModel cart = widget.cartModel;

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
              : const Text('Đặt đơn'),
        ),
      ),
    );
  }

  /// Xác nhận đặt đơn

  Future<void> _xacNhanDatDon(BuildContext context, CartModel cart) async {
    final bool? confirm = await showDialog<bool>(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Xác nhận đặt đơn'),
          content: const Text(
            'Ứng dụng sẽ gửi lại yêu cầu đặt đơn đang chờ nếu có. '
            'Nếu không có yêu cầu chờ, đơn mới sẽ được tạo từ giỏ hàng hiện tại.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Hủy'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Đặt'),
            ),
          ],
        );
      },
    );

    if (!context.mounted || confirm != true) return;

    final auth = context.read<AuthState>();

    try {
      // Xác định chủ thể đặt đơn: guest hoặc member:ID.
      final chuTheKey = await auth.layChuTheDatDon();

      if (!context.mounted) return;

      // Lấy thông tin bàn hiện tại.
      final tableProvider = context.read<TableProvider>();
      final banId = tableProvider.daDatBan ? tableProvider.banId : null;

      final laGuest = chuTheKey == 'guest';

      // Tạo đơn hoặc gửi lại yêu cầu đang chờ với cùng UUID và payload.
      late final Map<String, dynamic> ketQua;

      try {
        ketQua = await cart.datDon(
          api: auth.api,
          banId: banId,
          phuongThucThanhToan: cart.phuongThucThanhToan,
          chuTheKey: chuTheKey,
          guiKemToken: !laGuest,
          docYeuCauDonCho: (key) {
            return auth.docYeuCauDonCho(chuTheKey: key);
          },
          luuYeuCauDonCho: (key, duLieu) {
            return auth.luuYeuCauDonCho(chuTheKey: key, duLieu: duLieu);
          },
        );
      } on ApiLoiException catch (e) {
        if (e.statusCode == 409 && e.code == 'BAO_GIA_DA_THAY_DOI') {
          await auth.xoaYeuCauDonCho(chuTheKey: chuTheKey);

          if (!context.mounted) return;
          if (banId == null) return;

          final loiBaoGia = await cart.taiBaoGia(api: auth.api, banId: banId);

          if (!context.mounted) return;

          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                loiBaoGia == null
                    ? 'Giá món hoặc ưu đãi đã thay đổi. Báo giá mới đã được cập nhật. Vui lòng kiểm tra và xác nhận đặt đơn lại.'
                    : 'Giá đã thay đổi nhưng chưa thể cập nhật báo giá: $loiBaoGia',
              ),
              duration: const Duration(seconds: 6),
            ),
          );
          return;
        }

        const loiNghiepVu = {
          'BAN_KHONG_HOP_LE',
          'CHI_NHANH_TAM_NGHI',
          'CHUA_MO_CA',
          'MON_KHONG_BAN_TAI_CN',
          'MON_HET_HANG',
          'TUY_CHON_KHONG_HOP_LE',
          'TOPPING_KHONG_HOP_LE',
          'MA_TAT',
          'MA_HET_HAN',
          'MA_KHONG_AP_DUNG',
          'MA_HET_LUOT',
          'CHUA_DU_DIEU_KIEN',
          'VALIDATION',
        };

        if ((e.statusCode == 400 || e.statusCode == 409) &&
            loiNghiepVu.contains(e.code)) {
          await auth.xoaYeuCauDonCho(chuTheKey: chuTheKey);
        }

        rethrow;
      }

      if (!context.mounted) return;

      if (laGuest) {
        // Guest theo dõi bằng UUID.
        final maClient = ketQua['ma_client']?.toString();

        if (maClient == null || maClient.isEmpty) {
          throw const FormatException('Không nhận được mã UUID của đơn hàng.');
        }

        await auth.luuMaClient(maClient);

        // Chỉ xóa yêu cầu chờ sau khi đã lưu UUID để theo dõi đơn.
        await auth.xoaYeuCauDonCho(chuTheKey: chuTheKey);

        if (!context.mounted) return;
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => OrderTrackScreen(maClient: maClient),
          ),
        );
      } else {
        // Thành viên theo dõi bằng ID và JWT.
        final idRaw = ketQua['id'];
        final donHangId = idRaw is int
            ? idRaw
            : int.tryParse(idRaw?.toString() ?? '');

        if (donHangId == null || donHangId <= 0) {
          throw const FormatException(
            'Không nhận được ID đơn hàng thành viên.',
          );
        }
        // Chỉ xóa yêu cầu chờ sau khi đã xác nhận ID đơn hàng.
        await auth.xoaYeuCauDonCho(chuTheKey: chuTheKey);

        // Cập nhật số đơn đang xử lý trên huy hiệu.
        try {
          await auth.taiLichSuDon();
        } catch (_) {
          // Không để lỗi tải lại lịch sử ảnh hưởng đến đơn vừa đặt thành công.
        }

        if (!context.mounted) return;

        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => OrderTrackScreen(donHangId: donHangId),
          ),
        );
      }
    } catch (e) {
      if (!context.mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Đặt đơn thất bại: ${thongDiepLoi(e)}'),
          duration: const Duration(seconds: 4),
        ),
      );
    }
  }
}
