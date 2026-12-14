import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../api/api_service.dart';
import '../provider/table_provider.dart';
import '../utils/exceptions.dart';

/// Màn hình quét QR hoặc nhập mã bàn thủ công.
/// Gọi GET /api/ban/:maQr, xử lý lỗi 400 BAN_KHONG_HOP_LE và lỗi mạng.
class QrScannerScreen extends StatefulWidget {
  const QrScannerScreen({super.key});

  @override
  State<QrScannerScreen> createState() => _QrScannerScreenState();
}

class _QrScannerScreenState extends State<QrScannerScreen> {
  final _maQrController = TextEditingController();
  final MobileScannerController _cameraController = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.qrCode],
  );

  bool _dangXuLyQr = false;
  bool _dangTai = false;
  String? _loi;
  void _xuLyMaQr(BarcodeCapture capture) {
    if (_dangTai || _dangXuLyQr) return;

    for (final barcode in capture.barcodes) {
      final maQr = barcode.rawValue?.trim();

      if (maQr == null || maQr.isEmpty) continue;

      // Chặn việc xử lý cùng lúc nhiều lần.
      _dangXuLyQr = true;

      // Đưa mã QR vào ô nhập thủ công.
      _maQrController.text = maQr;

      // Sử dụng lại toàn bộ quy trình xác thực bàn hiện tại.
      _moBan().whenComplete(() {
        if (mounted) {
          setState(() {
            _dangXuLyQr = false;
          });
        }
      });

      return;
    }
  }

  @override
  void dispose() {
    _maQrController.dispose();
    _cameraController.dispose();
    super.dispose();
  }

  Future<void> _moBan() async {
    final maQr = _maQrController.text.trim();
    if (maQr.isEmpty) {
      setState(() => _loi = 'Vui lòng nhập hoặc quét mã QR bàn.');
      return;
    }

    setState(() {
      _dangTai = true;
      _loi = null;
    });

    try {
      final api = ApiService();

      // BƯỚC 1: Xác thực mã QR và lấy thông tin bàn.
      final data = await api.get('/api/ban/${Uri.encodeComponent(maQr)}');

      if (!mounted) return;

      final banData = Map<String, dynamic>.from(data as Map);

      final banId = int.tryParse(banData['id']?.toString() ?? '');
      final chiNhanhId = banData['chi_nhanh_id']?.toString();
      final tenBan = banData['ten_ban']?.toString();

      final banDangDung = banData['dang_dung'] == true;
      final chiNhanhDangHoatDong = banData['dang_hoat_dong'] == true;
      final coCaMo = banData['co_ca_mo'] == true;

      // BƯỚC 2: Kiểm tra dữ liệu bàn.
      if (banId == null || chiNhanhId == null || tenBan == null) {
        throw const FormatException(
          'Dữ liệu bàn trả về từ máy chủ không hợp lệ.',
        );
      }

      // BƯỚC 3: Kiểm tra trạng thái bàn.
      if (!banDangDung) {
        setState(() {
          _loi = 'Bàn này hiện không hoạt động. Vui lòng chọn bàn khác.';
        });
        return;
      }

      // BƯỚC 4: Kiểm tra trạng thái chi nhánh.
      if (!chiNhanhDangHoatDong) {
        setState(() {
          _loi = 'Chi nhánh hiện đang đóng cửa.';
        });
        return;
      }

      // BƯỚC 5: Kiểm tra ca làm việc.
      if (!coCaMo) {
        setState(() {
          _loi = 'Chi nhánh hiện chưa mở ca làm việc.';
        });
        return;
      }

      // BƯỚC 6: Lấy thực đơn của đúng chi nhánh.
      final menuData = await api.get(
        '/api/menu?chi_nhanh_id=${Uri.encodeQueryComponent(chiNhanhId)}',
      );

      if (!mounted) return;

      final menu = Map<String, dynamic>.from(menuData as Map);

      if (menu['chi_nhanh'] is! Map || menu['nhom'] is! List) {
        throw const FormatException('Dữ liệu thực đơn trả về không hợp lệ.');
      }

      final chiNhanh = Map<String, dynamic>.from(menu['chi_nhanh'] as Map);

      final tenChiNhanh = chiNhanh['ten']?.toString();

      if (tenChiNhanh == null || tenChiNhanh.isEmpty) {
        throw const FormatException(
          'Không tìm thấy tên chi nhánh trong dữ liệu thực đơn.',
        );
      }

      // BƯỚC 7: Lưu thông tin bàn và thực đơn.
      Provider.of<TableProvider>(context, listen: false).datBan(
        maQr,
        tenBan,
        chiNhanhId,
        tenChiNhanh,
        menu,
        coCaMo,
        banId: banId,
        banDangDung: banDangDung,
        chiNhanhDangHoatDong: chiNhanhDangHoatDong,
      );

      // BƯỚC 8: Quay về màn hình trước.
      Navigator.of(context).pop(true);
    } on ApiLoiException catch (e) {
      if (!mounted) return;

      setState(() {
        _loi = e.code == 'BAN_KHONG_HOP_LE'
            ? 'Mã bàn không hợp lệ: ${e.message}'
            : e.message;
      });
    } on MangLoiException catch (e) {
      if (!mounted) return;

      setState(() {
        _loi = e.message;
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        _loi = 'Không thể mở bàn: $e';
      });
    } finally {
      if (mounted) {
        setState(() {
          _dangTai = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Quét QR / Nhập mã bàn')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Quét mã QR trên bàn',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),

              const SizedBox(height: 12),

              // Camera QR Scanner.
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: SizedBox(
                  height: 260,
                  child: MobileScanner(
                    controller: _cameraController,
                    onDetect: _xuLyMaQr,
                  ),
                ),
              ),

              const SizedBox(height: 12),

              const Text(
                'Đưa mã QR vào khung camera để quét.',
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 24),

              const Divider(),

              const SizedBox(height: 12),

              const Text(
                'Hoặc nhập mã bàn thủ công',
                textAlign: TextAlign.center,
                style: TextStyle(fontWeight: FontWeight.bold),
              ),

              const SizedBox(height: 12),

              TextField(
                controller: _maQrController,
                decoration: const InputDecoration(
                  labelText: 'Mã QR bàn (32 ký tự hex)',
                  border: OutlineInputBorder(),
                ),
                enabled: !_dangTai,
                onSubmitted: (_) => _moBan(),
              ),

              const SizedBox(height: 16),

              if (_loi != null) ...[
                Text(
                  _loi!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: Colors.red),
                ),

                const SizedBox(height: 8),

                OutlinedButton(
                  onPressed: _dangTai ? null : _moBan,
                  child: const Text('Thử lại'),
                ),

                const SizedBox(height: 8),
              ],

              ElevatedButton(
                onPressed: _dangTai ? null : _moBan,
                child: _dangTai
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Text('Mở bàn'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
