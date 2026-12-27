import 'dart:async';

import '../utils/dinh_dang.dart';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/don_hang_tom_tat.dart';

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
  const OrderTrackScreen({super.key, this.maClient, this.donHangId})
    : assert(maClient != null || donHangId != null);

  /// UUID dùng để theo dõi đơn guest.
  final String? maClient;

  /// ID dùng để theo dõi đơn của thành viên.
  final int? donHangId;

  bool get laDonThanhVien => donHangId != null;

  @override
  State<OrderTrackScreen> createState() => _OrderTrackScreenState();
}

class _OrderTrackScreenState extends State<OrderTrackScreen>
    with WidgetsBindingObserver {
  // Timer theo dõi đơn
  Timer? _timer;

  // Du liệu đơn hiện tại
  DonHangTomTat? _donHangHienTai;

  // Trạng thái đang tải đầu tiên
  bool _dangTaiDau = true;

  bool _dangTaiDon = false;

  bool _dangHuyDon = false;

  // Dung polling khi server tra ve HTTP 429.
  bool _biGioiHan429 = false;

  String? _loiTaiDon;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Bat dau viec theo dõi
    _batDauTheoDoi();
  }

  @override
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    super.didChangeAppLifecycleState(state);

    if (state == AppLifecycleState.resumed) {
      // Chi tiep tuc polling neu khong bi server gioi han.
      if (!_biGioiHan429) {
        _batDauTheoDoi();
      }
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached) {
      // Ung dung xuong nen: dung polling.
      _timer?.cancel();
      _timer = null;
    }
  }

  /// Khởi động timer polling và tải đơn đầu tiên
  void _batDauTheoDoi() {
    if (!mounted) return;
    if (_biGioiHan429) return;

    // Không tiếp tục polling nếu đơn đã kết thúc.
    final trangThai = _donHangHienTai?.trangThai;
    if (trangThai == 'HOAN_TAT' || trangThai == 'HUY') {
      _timer?.cancel();
      _timer = null;
      return;
    }

    _timer?.cancel();
    _timer = null;

    _taiDonHang();

    _timer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!mounted) return;
      _taiDonHang();
    });
  }

  /// Thu lai theo yeu cau nguoi dung, cho phep go lai sau HTTP 429.
  void _thuLaiTaiDon() {
    if (!mounted || _dangTaiDon) return;

    _biGioiHan429 = false;
    _batDauTheoDoi();
  }

  /// Tải thông tin đơn hàng bằng ma_client
  Future<void> _taiDonHang() async {
    // Không cho phép request chồng lên nhau.
    if (_dangTaiDon || !mounted) return;

    _dangTaiDon = true;

    final auth = context.read<AuthState>();

    try {
      final String duongDan;
      final bool guiKemToken;

      if (widget.laDonThanhVien) {
        duongDan = '/api/don-hang/${widget.donHangId}';
        guiKemToken = true;
      } else {
        duongDan = '/api/don-hang/ma-client/${widget.maClient}';
        guiKemToken = false;
      }

      final body = await auth.api.get(duongDan, guiKemToken: guiKemToken);

      if (!mounted) return;

      if (body is! Map<String, dynamic>) {
        throw const FormatException('Dữ liệu đơn hàng từ server không hợp lệ.');
      }

      final donMoi = DonHangTomTat.tuJson(body);
      final donCu = _donHangHienTai;

      final bool trangThaiThayDoi =
          donCu == null || donCu.trangThai != donMoi.trangThai;

      final bool coThayDoi =
          donCu == null ||
          donCu.id != donMoi.id ||
          donCu.maDon != donMoi.maDon ||
          donCu.trangThai != donMoi.trangThai ||
          donCu.thanhTien != donMoi.thanhTien ||
          donCu.tongTienHang != donMoi.tongTienHang ||
          donCu.tienGiam != donMoi.tienGiam ||
          donCu.lyDoHuy != donMoi.lyDoHuy ||
          donCu.chiTiet.length != donMoi.chiTiet.length ||
          !_soSanhChiTiet(donCu.chiTiet, donMoi.chiTiet);

      if (coThayDoi || _dangTaiDau || _loiTaiDon != null) {
        setState(() {
          _donHangHienTai = donMoi;
          _dangTaiDau = false;
          _loiTaiDon = null;
        });
      }

      // Cập nhật huy hiệu khi trạng thái đơn thành viên thay đổi.
      if (widget.laDonThanhVien && trangThaiThayDoi) {
        try {
          await auth.taiLichSuDon();
        } catch (_) {
          // Lỗi tải lịch sử không làm gián đoạn theo dõi đơn.
        }
      }

      // Đơn đã kết thúc thì dừng polling.
      if (donMoi.trangThai == 'HOAN_TAT' || donMoi.trangThai == 'HUY') {
        _timer?.cancel();
        _timer = null;
      }
    } on MangLoiException {
      if (!mounted) return;

      setState(() {
        _dangTaiDau = false;
        _loiTaiDon = 'Mất kết nối mạng. Vui lòng thử lại.';
      });
    } on ApiLoiException catch (e) {
      if (!mounted) return;

      if (e.statusCode == 429) {
        _timer?.cancel();
        _timer = null;
        _biGioiHan429 = true;

        setState(() {
          _dangTaiDau = false;
          _loiTaiDon =
              'Máy chủ đang xử lý quá nhiều yêu cầu. Vui lòng chờ rồi thử lại.';
        });
      } else {
        setState(() {
          _dangTaiDau = false;
          _loiTaiDon = e.message;
        });
      }
    } on PhienHetHanException {
      if (!mounted) return;

      setState(() {
        _dangTaiDau = false;
        _loiTaiDon = 'Phiên đăng nhập đã hết hạn.';
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        _dangTaiDau = false;
        _loiTaiDon = 'Lỗi tải đơn hàng: ${thongDiepLoi(e)}';
      });
    } finally {
      _dangTaiDon = false;
    }
  }

  bool _soSanhChiTiet(List<ChiTietDonHang> cu, List<ChiTietDonHang> moi) {
    if (cu.length != moi.length) return false;

    for (int i = 0; i < cu.length; i++) {
      final a = cu[i];
      final b = moi[i];

      if (a.id != b.id ||
          a.tenMon != b.tenMon ||
          a.donGia != b.donGia ||
          a.phuThu != b.phuThu ||
          a.soLuong != b.soLuong ||
          a.thanhTien != b.thanhTien ||
          a.ghiChu != b.ghiChu ||
          a.tuyChon.length != b.tuyChon.length ||
          a.topping.length != b.topping.length) {
        return false;
      }

      for (int j = 0; j < a.tuyChon.length; j++) {
        final x = a.tuyChon[j];
        final y = b.tuyChon[j];

        if (x.id != y.id || x.ten != y.ten || x.phuThu != y.phuThu) {
          return false;
        }
      }

      for (int j = 0; j < a.topping.length; j++) {
        final x = a.topping[j];
        final y = b.topping[j];

        if (x.id != y.id ||
            x.ten != y.ten ||
            x.gia != y.gia ||
            x.soLuong != y.soLuong) {
          return false;
        }
      }
    }

    return true;
  }

  /// Huy timer va go observer khi roi khoi man hinh
  @override
  void dispose() {
    _timer?.cancel();
    _timer = null;
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Ham xu ly hien thi dont hang
  Widget _xuLyDonHang() {
    // Chưa có dữ liệu và đang tải.
    if (_dangTaiDau) {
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

    // Tải lần đầu thất bại.
    if (_donHangHienTai == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 56, color: Colors.red),
              const SizedBox(height: 12),
              Text(
                _loiTaiDon ?? 'Không thể tải thông tin đơn hàng.',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _dangTaiDon ? null : _thuLaiTaiDon,
                icon: const Icon(Icons.refresh),
                label: const Text('Thử lại'),
              ),
            ],
          ),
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
          // Thông báo khi cập nhật đơn hàng thất bại.
          if (_loiTaiDon != null)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.orange.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.orange.shade200),
              ),
              child: Row(
                children: [
                  const Icon(Icons.wifi_off, color: Colors.deepOrange),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Chưa thể cập nhật: $_loiTaiDon',
                      style: const TextStyle(color: Colors.deepOrange),
                    ),
                  ),
                  TextButton(
                    onPressed: _dangTaiDon ? null : _thuLaiTaiDon,
                    child: const Text('Thử lại'),
                  ),
                ],
              ),
            ),

          // Thông tin đơn hàng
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

  /// Hiển thị thông tin tổng quan của đơn hàng.
  Widget _xuLyThongTinDon(DonHangTomTat don) {
    Widget dongThongTin(String nhan, String giaTri) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 5),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 4,
              child: Text(nhan, style: const TextStyle(color: Colors.black54)),
            ),
            Expanded(
              flex: 6,
              child: Text(
                giaTri,
                textAlign: TextAlign.end,
                style: const TextStyle(fontWeight: FontWeight.w500),
              ),
            ),
          ],
        ),
      );
    }

    return Card(
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.receipt_long,
                  color: Colors.deepOrange,
                  size: 28,
                ),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'Thông tin đơn hàng',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            const Divider(height: 24),

            dongThongTin('Mã đơn hàng', don.maDon),

            if (don.tenBan?.trim().isNotEmpty == true)
              dongThongTin('Bàn', don.tenBan!.trim()),

            if (don.chiNhanhTen?.trim().isNotEmpty == true)
              dongThongTin('Chi nhánh', don.chiNhanhTen!.trim()),

            if (don.taoLuc != null)
              dongThongTin('Thời gian đặt', dinhDangThoiGian(don.taoLuc)),

            dongThongTin('Trạng thái', nhanTrangThaiDon(don.trangThai)),

            const Divider(height: 24),

            dongThongTin('Tổng tiền hàng', dinhDangTien(don.tongTienHang)),

            dongThongTin('Giảm giá', '-${dinhDangTien(don.tienGiam)}'),

            const Divider(),

            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Tổng thanh toán',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                ),
                Text(
                  dinhDangTien(don.thanhTien),
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.deepOrange,
                  ),
                ),
              ],
            ),

            if (don.trangThai == 'HUY' &&
                don.lyDoHuy?.trim().isNotEmpty == true) ...[
              const Divider(height: 24),
              const Text(
                'Lý do hủy đơn',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: Colors.red,
                ),
              ),
              const SizedBox(height: 6),
              Text(don.lyDoHuy!.trim()),
            ],
          ],
        ),
      ),
    );
  }

  /// Hien thi trang thai don theo chieu dan CHO_PHA → DANG_PHA → HOAN_TAT/HUY
  Widget _xuLyTrangThai(DonHangTomTat don) {
    // Dong gi assumption: format hien thi theo AGENTS.md
    final Map<String, String> hienThiTrangThai = {
      'CHO_PHA': 'Chờ pha',
      'DANG_PHA': 'Đang pha',
      'HOAN_TAT': 'Hoàn thành',
      'HUY': 'Đã hủy',
    };

    final String tenTrangThai =
        hienThiTrangThai[don.trangThai] ?? don.trangThai;

    // Màu cho tung trang thai
    final Color mauTrangThai =
        {
          'CHO_PHA': Colors.orange,
          'DANG_PHA': Colors.blue,
          'HOAN_TAT': Colors.green,
          'HUY': Colors.red,
        }[don.trangThai] ??
        Colors.grey;

    return Row(
      children: [
        Icon(_layIconTrangThai(don.trangThai), color: mauTrangThai, size: 20),
        const SizedBox(width: 8),
        Text(
          tenTrangThai,
          style: TextStyle(color: mauTrangThai, fontWeight: FontWeight.w500),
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Chi tiết đơn hàng',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),

        if (don.chiTiet.isEmpty)
          const Text(
            'Chưa có thông tin chi tiết món.',
            style: TextStyle(color: Colors.grey),
          )
        else
          ...don.chiTiet.map((mon) {
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Text(
                            '${mon.tenMon} x${mon.soLuong}',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 15,
                            ),
                          ),
                        ),
                        Text(
                          dinhDangTien(mon.thanhTien),
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),

                    const SizedBox(height: 6),

                    Text(
                      'Đơn giá: ${dinhDangTien(mon.donGia)}',
                      style: const TextStyle(color: Colors.grey),
                    ),

                    if (mon.phuThu > 0)
                      Text(
                        'Phụ thu: ${dinhDangTien(mon.phuThu)}',
                        style: const TextStyle(color: Colors.grey),
                      ),

                    if (mon.tuyChon.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      const Text(
                        'Tùy chọn:',
                        style: TextStyle(fontWeight: FontWeight.w500),
                      ),
                      ...mon.tuyChon.map(
                        (tuyChon) => Padding(
                          padding: const EdgeInsets.only(left: 8, top: 2),
                          child: Text(
                            '- ${tuyChon.ten}'
                            '${tuyChon.phuThu > 0 ? ' (+${dinhDangTien(tuyChon.phuThu)})' : ''}',
                          ),
                        ),
                      ),
                    ],

                    if (mon.topping.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      const Text(
                        'Topping:',
                        style: TextStyle(fontWeight: FontWeight.w500),
                      ),
                      ...mon.topping.map(
                        (topping) => Padding(
                          padding: const EdgeInsets.only(left: 8, top: 2),
                          child: Text(
                            '- ${topping.ten} ×${topping.soLuong} (+${dinhDangTien(topping.gia * topping.soLuong)})',
                          ),
                        ),
                      ),
                    ],

                    if (mon.ghiChu != null &&
                        mon.ghiChu!.trim().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        'Ghi chú: ${mon.ghiChu}',
                        style: const TextStyle(
                          color: Colors.grey,
                          fontStyle: FontStyle.italic,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            );
          }),
      ],
    );
  }

  /// Nút hủy đơn, chỉ hiển thị khi đơn đang chờ pha.
  Widget _xuLyNutHuyDon(DonHangTomTat don) {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton.icon(
        onPressed: _dangHuyDon ? null : () => _xacNhanHuyDon(don),
        icon: const Icon(Icons.cancel_outlined),
        label: Text(_dangHuyDon ? 'Đang hủy đơn...' : 'Hủy đơn'),
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.red,
          foregroundColor: Colors.white,
        ),
      ),
    );
  }

  /// Xác nhận và gửi yêu cầu hủy đơn lên backend.
  Future<void> _xacNhanHuyDon(DonHangTomTat don) async {
    if (don.trangThai != 'CHO_PHA' || _dangHuyDon) return;

    final lyDoController = TextEditingController();

    try {
      final String? lyDo = await showDialog<String>(
        context: context,
        builder: (dialogContext) {
          return AlertDialog(
            title: const Text('Xác nhận hủy đơn'),
            content: TextField(
              controller: lyDoController,
              maxLength: 255,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Lý do hủy',
                hintText: 'Ví dụ: Đổi ý, đặt nhầm đơn...',
                border: OutlineInputBorder(),
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(dialogContext),
                child: const Text('Quay lại'),
              ),
              ElevatedButton(
                onPressed: () {
                  Navigator.pop(dialogContext, lyDoController.text.trim());
                },
                child: const Text('Xác nhận hủy'),
              ),
            ],
          );
        },
      );

      if (lyDo == null || !mounted) return;

      if (lyDo.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Vui lòng nhập lý do hủy đơn.')),
        );
        return;
      }

      setState(() {
        _dangHuyDon = true;
      });

      final auth = context.read<AuthState>();

      if (widget.laDonThanhVien) {
        await auth.api.patch(
          '/api/don-hang/${widget.donHangId}/trang-thai',
          duLieu: {'trang_thai': 'HUY', 'ly_do_huy': lyDo},
          guiKemToken: true,
        );
      } else {
        await auth.api.post(
          '/api/don-hang/ma-client/${widget.maClient}/huy',
          duLieu: {'ly_do_huy': lyDo},
          guiKemToken: false,
        );
      }

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã gửi yêu cầu hủy đơn thành công.')),
      );

      // Tải lại trạng thái mới nhất từ backend.
      await _taiDonHang();
    } on ApiLoiException catch (e) {
      if (!mounted) return;

      if (e.statusCode == 409) {
        // Trạng thái đơn đã thay đổi trên backend.
        await _taiDonHang();

        if (!mounted) return;

        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Đơn hàng đã thay đổi trạng thái. '
              'Thông tin mới nhất đã được cập nhật.',
            ),
            behavior: SnackBarBehavior.floating,
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Không thể hủy đơn: ${e.message}'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Không thể hủy đơn: ${thongDiepLoi(e)}'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      lyDoController.dispose();

      if (mounted) {
        setState(() {
          _dangHuyDon = false;
        });
      }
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
  const DonCuaToiScreen({super.key});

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
    _maClient = auth.maClient;
  }

  /// Kiem tra xem co the goi API khong
  bool _theoTheCanGoiAPI() {
    final auth = context.read<AuthState>();

    // Cho phép khách vãng lai và tài khoản KHACH theo dõi đơn.
    return !auth.daDangNhap || auth.laKhach;
  }

  @override
  Widget build(BuildContext context) {
    // Kiem tra quyen truy cap
    if (!_theoTheCanGoiAPI()) {
      return const Center(child: Text('Bạn không có quyền xem đơn của tôi'));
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
        Expanded(child: OrderTrackScreen(maClient: _maClient!)),
      ],
    );
  }
}
