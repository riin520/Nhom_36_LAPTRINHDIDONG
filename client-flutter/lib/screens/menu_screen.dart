import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../api/api_service.dart';
import '../provider/table_provider.dart';
import '../utils/exceptions.dart';
import 'qr_scanner_screen.dart';

/// Màn hình thực đơn gọi GET /api/menu?chi_nhanh_id=...
/// Hiển thị món theo nhóm bằng ListView.builder, có 3 trạng thái và ảnh có loadingBuilder/errorBuilder.
class MenuScreen extends StatefulWidget {
  const MenuScreen({super.key});

  @override
  State<MenuScreen> createState() => _MenuScreenState();
}

class _MenuScreenState extends State<MenuScreen> {
  bool _dangTai = true;
  String? _loi;
  List<Map<String, dynamic>> _nhomMon = [];

  @override
  void initState() {
    super.initState();
    _taiMenu();
  }

  Future<void> _taiMenu() async {
    setState(() {
      _dangTai = true;
      _loi = null;
    });

    final table = Provider.of<TableProvider>(context, listen: false);
    final cnId = table.chiNhanhId ?? '1';

    try {
      final data = await ApiService().get('/api/menu?chi_nhanh_id=$cnId');
      if (!mounted) return;
      final map = data as Map<String, dynamic>;
      final rawNhom = (map['nhom'] as List<dynamic>? ?? []);
      setState(() {
        _nhomMon = rawNhom.cast<Map<String, dynamic>>();
      });
    } on ApiLoiException catch (e) {
      if (!mounted) return;
      setState(() => _loi = e.message);
    } on MangLoiException catch (e) {
      if (!mounted) return;
      setState(() => _loi = e.message);
    } catch (e) {
      if (!mounted) return;
      setState(() => _loi = 'Lỗi tải thực đơn: $e');
    } finally {
      if (mounted) setState(() => _dangTai = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final table = context.watch<TableProvider>();
    final title = table.tenBan != null ? 'Thực đơn · ${table.tenBan}' : 'Thực đơn';

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          IconButton(
            icon: const Icon(Icons.qr_code_scanner),
            tooltip: 'Quét / Nhập mã bàn',
            onPressed: () async {
              final ok = await Navigator.of(context).push<bool>(
                MaterialPageRoute(builder: (_) => const QrScannerScreen()),
              );
              if (!mounted) return;
              if (ok == true) _taiMenu();
            },
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_dangTai) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_loi != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(_loi!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.red)),
              const SizedBox(height: 12),
              ElevatedButton(onPressed: _taiMenu, child: const Text('Thử lại')),
            ],
          ),
        ),
      );
    }
    if (_nhomMon.isEmpty) {
      return const Center(child: Text('Chưa có món nào.'));
    }

    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: _nhomMon.length,
      itemBuilder: (context, index) {
        final nhom = _nhomMon[index];
        final tenNhom = (nhom['ten'] ?? '').toString();
        final dsMon = (nhom['mon'] as List<dynamic>? ?? []).cast<Map<String, dynamic>>();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(
                tenNhom,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
            ),
            ...dsMon.map(_buildMonTile),
          ],
        );
      },
    );
  }

  Widget _buildMonTile(Map<String, dynamic> mon) {
    final hetHang = mon['het_hang'] == true;
    final ten = (mon['ten'] ?? '').toString();
    final gia = mon['gia'] ?? 0;
    final anhUrl = mon['anh_url']?.toString();

    return Opacity(
      opacity: hetHang ? 0.45 : 1.0,
      child: Card(
        child: ListTile(
          leading: anhUrl != null && anhUrl.startsWith('http')
              ? ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: Image.network(
                    anhUrl,
                    width: 56,
                    height: 56,
                    fit: BoxFit.cover,
                    loadingBuilder: (context, child, progress) =>
                        progress == null ? child : const SizedBox(width: 56, height: 56, child: Center(child: CircularProgressIndicator(strokeWidth: 2))),
                    errorBuilder: (context, error, stack) => const Icon(Icons.local_cafe, size: 40),
                  ),
                )
              : const Icon(Icons.local_cafe, size: 40),
          title: Text(ten),
          subtitle: Text(hetHang ? '$gia đ · Hết hàng' : '$gia đ'),
        ),
      ),
    );
  }
}
