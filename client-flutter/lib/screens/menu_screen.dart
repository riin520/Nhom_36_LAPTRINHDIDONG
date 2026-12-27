import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../api/api_service.dart';
import '../models/mon_model.dart';
import '../provider/table_provider.dart';
import '../utils/dinh_dang.dart';
import '../utils/exceptions.dart';
import 'item_options_screen.dart';
import 'qr_scanner_screen.dart';

/// Màn hình thực đơn GET /api/menu?chi_nhanh_id=...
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
    final cnId = table.chiNhanhId;

    if (cnId == null || cnId.isEmpty) {
      if (!mounted) return;

      setState(() {
        _loi = 'Vui lòng quét mã QR bàn trước khi xem thực đơn.';
        _dangTai = false;
      });
      return;
    }

    try {
      final data = await ApiService().get('/api/menu?chi_nhanh_id=$cnId');

      if (!mounted) return;

      if (data is! Map || data['nhom'] is! List) {
        throw const FormatException('Dữ liệu thực đơn không hợp lệ.');
      }

      final rawNhom = data['nhom'] as List;

      final nhomMoi = rawNhom.map((item) {
        if (item is! Map || item['mon'] is! List) {
          throw const FormatException('Dữ liệu nhóm món không hợp lệ.');
        }

        return Map<String, dynamic>.from(item);
      }).toList();

      if (!mounted) return;

      setState(() {
        _nhomMon = nhomMoi;
      });

      table.capNhatMenu({'nhom': nhomMoi});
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
      if (mounted) {
        setState(() => _dangTai = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final table = context.watch<TableProvider>();

    final title = table.tenBan != null
        ? 'Thực đơn · ${table.tenBan}'
        : 'Thực đơn';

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

              if (ok == true) {
                _taiMenu();
              }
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
              Text(
                _loi!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.red),
              ),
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

        final dsMon = (nhom['mon'] as List<dynamic>? ?? [])
            .whereType<Map>()
            .map((item) => Mon.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(top: 12, bottom: 10),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.local_cafe_outlined,
                    color: Theme.of(context).colorScheme.onPrimaryContainer,
                    size: 22,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      tenNhom,
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.bold,
                        color: Theme.of(context).colorScheme.onPrimaryContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            ...dsMon.map(_buildMonTile),
          ],
        );
      },
    );
  }

  Widget _buildMonTile(Mon mon) {
    final hetHang = mon.hetHang;
    final anhUrl = mon.anhUrl;

    return Opacity(
      opacity: hetHang ? 0.45 : 1.0,
      child: Card(
        clipBehavior: Clip.antiAlias,
        margin: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          onTap: hetHang
              ? null
              : () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => ItemOptionsScreen(mon: mon),
                    ),
                  );
                },
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: anhUrl != null && anhUrl.startsWith('http')
                      ? Image.network(
                          anhUrl,
                          width: 100,
                          height: 100,
                          fit: BoxFit.cover,
                          loadingBuilder: (context, child, progress) {
                            if (progress == null) return child;

                            return const SizedBox(
                              width: 100,
                              height: 100,
                              child: Center(
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              ),
                            );
                          },
                          errorBuilder: (context, error, stack) {
                            return Container(
                              width: 100,
                              height: 100,
                              color: Colors.grey.shade200,
                              child: const Icon(Icons.local_cafe, size: 42),
                            );
                          },
                        )
                      : Container(
                          width: 100,
                          height: 100,
                          color: Colors.grey.shade200,
                          child: const Icon(Icons.local_cafe, size: 42),
                        ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        mon.ten,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '${dinhDangTien(mon.gia)}${hetHang ? ' · Hết hàng' : ''}',
                        style: TextStyle(
                          fontSize: 14,
                          color: hetHang ? Colors.red : Colors.green.shade700,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                const Icon(Icons.add_circle_outline, size: 28),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
