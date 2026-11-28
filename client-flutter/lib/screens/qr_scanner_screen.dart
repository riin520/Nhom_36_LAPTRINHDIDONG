import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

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
  bool _dangTai = false;
  String? _loi;

  @override
  void dispose() {
    _maQrController.dispose();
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
      final data = await api.get('/api/ban/${Uri.encodeComponent(maQr)}');
      if (!mounted) return;

      final map = data as Map<String, dynamic>;
      final tenBan = (map['ten_ban'] ?? 'Bàn').toString();
      final chiNhanhId = (map['chi_nhanh_id'] ?? 1).toString();
      final tenChiNhanh = (map['ten_chi_nhanh'] ?? 'Chi nhánh $chiNhanhId').toString();
      final coCaMo = map['co_ca_mo'] == true;

      Provider.of<TableProvider>(context, listen: false).datBan(
        maQr,
        tenBan,
        chiNhanhId,
        tenChiNhanh,
        map,
        coCaMo,
      );

      Navigator.of(context).pop(true);
    } on ApiLoiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loi = e.code == 'BAN_KHONG_HOP_LE'
            ? 'Mã bàn không hợp lệ (BAN_KHONG_HOP_LE): ${e.message}'
            : e.message;
      });
    } on MangLoiException catch (e) {
      if (!mounted) return;
      setState(() => _loi = e.message);
    } catch (e) {
      if (!mounted) return;
      setState(() => _loi = 'Lỗi không xác định: $e');
    } finally {
      if (mounted) setState(() => _dangTai = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Quét QR / Nhập mã bàn')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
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
    );
  }
}
