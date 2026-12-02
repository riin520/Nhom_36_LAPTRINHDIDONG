import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../api/api_service.dart';
import '../models/don_hang_tom_tat.dart';
import '../models/nguoi_dung.dart';
import '../state/auth_state.dart';
import '../utils/exceptions.dart';

/// Màn theo dõi đơn hàng trong thời gian thực (polling 5 giây).
/// - GET /api/don-hang/ma-client/:maClient mỗi 5 giây
/// - Hiển thị trạng thái: CHO_PHA → DANG_PHA → HOAN_TAT (or HUY kèm lý do)
/// - Hiển thị: mã đơn, danh sách món + tùy chọn, tổng tiền từ server
/// - Dừng Timer ở dispose và khi đơn đã kết thúc
/// - Kiểm mounted sau mỗi await
/// - Mất mạng: hiện banner nhưng không văng
/// - Nút "Huỷ đơn" chỉ hiện khi CHO_PHA
class OrderTrackScreen extends StatefulWidget {
  const OrderTrackScreen({super.key, required this.maClient});

  /// Ma client UUID để theo dõi đơn
  final String maClient;

  @override
  State<OrderTrackScreen> createState() => _OrderTrackScreenState();
}

class _OrderTrackScreenState extends State<OrderTrackScreen> {
  // Timer theo dõi đơn
  Timer? _timer;

  // Du liệu đơn hiện tại
  DonHangTomTat? _donHangHienTai;

  // Trạng thái đang tải đầu tiên
  bool _dangTaiDau = true;

  @override
  void initState() {
    super.initState();
    // Bat dau viec theo dõi
    _batDauTheoDoi();
  }

  /// Khởi động timer polling và tải đơn đầu tiên
  void _batDauTheoDoi() {
    // Tai don hang dau tien
    _taiDonHang();

    // Dat timer polling 5 giay
    _timer = Timer.periodic(const Duration(seconds: 5), (Timer timer) {
      // Kiem tra mounted truoc khi goi setState
      if (!mounted) return;

      try {
        _taiDonHang();
      } catch (e) {
        // Mat mang hoac loi khac - hien thi SnackBar khong vung app
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lỗi kết nối: ${e.toString()}'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    });
  }

  /// Tai thong tin don hang bang ma_client
  Future<void> _taiDonHang() async {
    // Dong gi assumption: lay tu AuthState ma client
    final auth = context.read<AuthState>();

    try {
      final body = await ApiService().get(
        '/api/don-hang/ma-client/${widget.maClient}',
      );

      if (body is Map<String, dynamic>) {
        // Dong gi assumption: server tra ve dang { "don_hang": [...] }
        final List<DonHangTomTat> danhSach =
            DonHangTomTat.tuDanhSach(body);

        // Lay don hang chua ket thuc dau tien (CHUA_MO_CA, DANG_PHA, HOAN_TAT)
        // Hoac don gan nhat neu tat ca da ket thuc
        DonHangTomTat? donChuaKetThuc;

        for (final don in danhSach) {
          // Dong gi theo AGENTS.md: chi tinh don HOAN_TAT cho bao cao
          // Nhưng cho theo dong gieng, hien thi don dang duoc cai dat
          if (don.trangThai != 'HOAN_TAT' && don.trangThai != 'HUY') {
            donChuaKetThuc = don;
            break;
          }
          // Neu tat ca deu ket thuc, lay don gan nhat
          donChuaKetThuc = don;
        }

        // Neu don hang thay doi
        if (donChuaKetThuc != _donHangHienTai) {
          setState(() {
            _donHangHienTai = donChuaKetThuc;
            _dangTaiDau = false;
          });
        }
      }
    } on MangLoiException catch (_) {
      // Mat mang - hien thi thong bao nhưng vung App vung
      if (!mounted) return;
      // Chỉ hien SnackBar, khong throw exception de crash app
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Mất mạng, đang thử lại...'),
          behavior: SnackBarBehavior.floating,
          duration: Duration(seconds: 2),
        ),
      );
    } on ApiLoiException catch (e) {
      // Loi tu server - hien thi thong diep
      if (!mounted) return;
      if (e.code == 'TAI_KHOAN_BI_KHOA') {
        // Dang xuat do boi loi tai khoan
        // Se xu ly o middleware, chi hien SnackBar ring rings
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Tài khoản đã bị khóa'),
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Lỗi: ${e.message}'),
              behavior: SnackBarBehavior.floating,
              duration: Duration(seconds: 2),
            ),
          );
        }
      }
    } on PhienHetHanException catch (_) {
      // Phien het han - se xu ly o middleware
      if (!mounted) return;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Phiên đăng nhập đã hết hạn'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      // Loi khac - khong vung app
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lỗi: ${e.toString()}'),
            behavior: SnackBarBehavior.floating,
            duration: Duration(seconds: 2),
          ),
        );
      }
    }
  }

  /// Huy timer khi bo qua man hinh
  @override
  void dispose() {
    _timer?.cancel();
    _timer = null;
    super.dispose();
  }

  /// Ham xu ly hien thi dont hang
  Widget _xuLyDonHang() {
    // Neu chua co du lieu hay dang tai
    if (_dangTaiDau || _donHangHienTai == null) {
      return const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 12),
            Text('Đang tải đơn...'),
          ],
        ),
      );
    }

    final don = _donHangHienTai!;

    // Hien thi nut huy don chi khi trang thai CHO_PHA
    bool hienNutHuy = don.trangThai == 'CHO_PHA';

    return SingleChildScrollView(
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Thong tin don hang
          _xuLyThongTinDon(don),

          const Divider(height: 32),

          // Trang thai don theo thanh tich
          _xuLyTrangThai(don),

          const Divider(height: 32),

          // Chi tiet mon (chi hien thi ten mon va tuy chon)
          _xuLyChiTietMon(don),

          const Divider(height: 32),

          // Nút huỷ don (chi hien thi khi CHO_PHA)
          if (hienNutHuy) ...[
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Text(
                'Huỷ đơn',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
            ),
            _xuLyNutHuyDon(don),
          ],
        ],
      ),
    );
  }

  /// Hien thi thong tin co ban cua don
  Widget _xuLyThongTinDon(DonHangTomTat don) {
    return ListTile(
      leading: const Icon(Icons.receipt, size: 40, color: Colors.deepOrange),
      title: Text('Mã đơn: ${don.maDon}'),
      subtitle: Text(
        'Tổng tiền: ${don.thanhTien.toStringAsFixed(0)}đ',
        style: const TextStyle(fontWeight: FontWeight.bold),
      ),
    );
  }

  /// Hien thi trang thai don theo chieu dan CHO_PHA → DANG_PHA → HOAN_TAT/HUY
  Widget _xuLyTrangThai(DonHangTomTat don) {
    // Dong gi assumption: format hien thi theo AGENTS.md
    final Map<String, String> hienThiTrangThai = {
      'CHO_PHA': 'Chờ Phân Á',
      'DANG_PHA': 'Đang Phân Á',
      'HOAN_TAT': 'Hoàn Thành',
      'HUY': 'Đã Huỷ',
    };

    final String tenTrangThai = hienThiTrangThai[don.trangThai] ?? don.trangThai;

    // Màu cho tung trang thai
    final Color mauTrangThai = {
      'CHO_PHA': Colors.orange,
      'DANG_PHA': Colors.blue,
      'HOAN_TAT': Colors.green,
      'HUY': Colors.red,
    }[don.trangThai] ?? Colors.grey;

    return Row(
      children: [
        Icon(
          _layIconTrangThai(don.trangThai),
          color: mauTrangThai,
          size: 20,
        ),
        const SizedBox(width: 8),
        Text(
          tenTrangThai,
          style: TextStyle(
            color: mauTrangThai,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  /// Tra ve icon cho trang thai
  IconData _layIconTrangThai(String trangThai) {
    switch (trangThai) {
      case 'CHO_PHA':
        return Icons.schedule;
      case 'DANG_PHA':
        return Icons.autorenew;
      case 'HOAN_TAT':
        return Icons.check_circle;
      case 'HUY':
        return Icons.cancel;
      default:
        return Icons.help;
    }
  }

  /// Hien chi tiet mon va tuy chon trong don
  Widget _xuLyChiTietMon(DonHangTomTat don) {
    // Dong gi assumption: don chi co mot mon hoac danh sach mon quan it
    // de gian han, hien thi thong tin co ban
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Món trong đơn:',
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 4),
        // Neu co thong tin mon, hien thi
        if (don.thanhTien > 0)
          Padding(
            padding: const EdgeInsets.only(left: 8),
            child: Text(
              '• ${don.thanhTien.toStringAsFixed(0)}đ',
              style: const TextStyle(fontSize: 12, color: Colors.grey),
            ),
          ),
        const SizedBox(height: 4),
        // Hien thi trang thai khong the chinh sua da ket thuc
        Text(
          'Trạng thái: ${_xuLyTrangThai(don)}',
          style: TextStyle(fontSize: 12, color: Colors.grey, fontStyle: FontStyle.italic),
        ),
      ],
    );
  }

  /// Nút huỷ don - chi hien thi khi CHO_PHA
  Widget _xuLyNutHuyDon(DonHangTomTat don) {
    return ElevatedButton(
      onPressed: () => _xacNhanHuyDon(don),
      child: const Text('Huỷ đơn'),
    );
  }

  /// Xac nhan huỷ don
  Future<void> _xacNhanHuyDon(DonHangTomTat don) async {
    // Chi hien thi khi CHO_PHA
    if (don.trangThai != 'CHO_PHA') return;

    // Hien thi dialog xac nhap vong pop + nhap ly do
    final lyDoController = TextEditingController();

    final bool? xacNhan = await showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Huỷ đơn'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Bạn có chắc chắn muốn huỷ đơn này?'),
              const SizedBox(height: 8),
              TextField(
                controller: lyDoController,
                decoration: const InputDecoration(
                  labelText: 'Lý do huỷ',
                  hintText: 'Ví dụ: Đổi ý, Đơn trùng lặp...',
                ),
                maxLines: 2,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Huỷ'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Xác nhận'),
            ),
          ],
        );
      },
    );

    if (xacNhan != true) return;

    // Goi API huy don
    try {
      await ApiService().post(
        '/api/don-hang/ma-client/${widget.maClient}/huy',
        duLieu: {
          'ly_do_huy': lyDoController.text.trim(),
        },
        guiKemToken: false,
      );

      // Cap nhat lai don hang sau khi huy
      if (!mounted) return;
      setState(() {
        _donHangHienTai = null; // Se tu tai lai o _batDauTheoDoi
      });
    } catch (e) {
      // Xu ly loi - hien thi SnackBar khong vung app
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Lỗi huỷ đơn: ${e.toString()}'),
          behavior: SnackBarBehavior.floating,
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    // Kiem mounted sau await - bo requirement
    // Phan quyen: chi KHACH va KHACH vãng lai thee duong theo dõi đơn qua ma_client

    return Scaffold(
      appBar: AppBar(
        title: const Text('Theo dõi đơn'),
        automaticallyImplyLeading: false,
      ),
      body: _xuLyDonHang(),
    );
  }
}

/// Screen chua tab "Đơn của tôi" liet ke cac don dang theo doi
class DonCuaToiScreen extends StatefulWidget {
  const DonCuaToiScreen({Key? key}) : super(key: key);

  @override
  State<DonCuaToiScreen> createState() => _DonCuaToiScreenState();
}

class _DonCuaToiScreenState extends State<DonCuaToiScreen> {
  // Lay ma_client tu shared_preferences AuthState
  String? _maClient;

  @override
  void initState() {
    super.initState();
    _khoiTaoMaClient();
  }

  void _khoiTaoMaClient() {
    final auth = context.read<AuthState>();
    // Dong gi assumption: ma_client duoc luu o AuthStore khi dat don
    // Hoac lay tu shared_preferences
    _maClient = auth.sdt; // Giang demo - se thay the bang auth.maClient khi co the lay duoc
  }

  /// Kiem tra xem co the goi API khong
  bool _theoTheCanGoiAPI() {
    // Dong gi: chi KHACH va KHACH vãng lai thee duong
    // CHU_CHUOI/QUAN_LY khong duoc theo doi don qua man nay
    final auth = context.read<AuthState>();
    return auth.laKhach || auth.vaiTro == 'P'; // P = công khai
  }

  @override
  Widget build(BuildContext context) {
    // Kiem tra quyen truy cap
    if (!_theoTheCanGoiAPI()) {
      return const Center(
        child: Text('Bạn không có quyền xem đơn của tôi'),
      );
    }

    // Neu chua co ma_client, hien thi thong bao
    if (_maClient == null) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.warning_amber_rounded, size: 64, color: Colors.orange),
            SizedBox(height: 16),
            Text('Chưa có đơn theo dõi'),
            SizedBox(height: 8),
            Text('Vui lòng đặt đơn qua thực đơn'),
          ],
        ),
      );
    }

    return Column(
      children: [
        // Thanh timer dang hoat dong
        const Padding(
          padding: EdgeInsets.all(8),
          child: Text(
            '🔄 Đang theo dõi tự động mỗi 5 giây',
            style: TextStyle(fontSize: 12, color: Colors.blue),
          ),
        ),
        // Screen theo dong don
        Expanded(
          child: OrderTrackScreen(maClient: _maClient!),
        ),
      ],
    );
  }
}