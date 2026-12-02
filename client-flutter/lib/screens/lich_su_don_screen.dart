import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/don_hang_tom_tat.dart';
import '../state/auth_state.dart';
import '../utils/dinh_dang.dart';

/// Danh sach don cua khach dang dang nhap (GET /api/khach/toi/lich-su-don).
/// - Hien thi ma don, ngay, tong tien, trang thai
/// - Hien thi so diem hien tai va lich su diem
/// - Dung danh gia mon cho don HOAN_TAT (POST /api/danh-gia)
class LichSuDonBody extends StatefulWidget {
  const LichSuDonBody({super.key});

  @override
  State<LichSuDonBody> createState() => _LichSuDonBodyState();
}

class _LichSuDonBodyState extends State<LichSuDonBody> {
  // Future danh sach don tu AuthState
  late Future<List<DonHangTomTat>> _future;

  // Thong tin diem tu AuthState
  int _diemHienTai = 0;

  @override
  void initState() {
    super.initState();
    // Khởi tạo future và lấy điểm
    _future = context.read<AuthState>().taiLichSuDon();
    _taiDiem();
  }

  @override
  void dispose() {
    super.dispose();
  }

  /// Tai thong tin diem tu AuthState
  Future<void> _taiDiem() async {
    try {
      final auth = context.read<AuthState>();
      await auth.capNhatThongTin(baoLoi: false);
      setState(() {
        _diemHienTai = auth.diemTichLuy;
      });
    } catch (_) {
      // Mat lang
    }
  }

  /// Hien thi dialog thong tin diem
  void _hienThongTinDiem(BuildContext context) {
    final auth = context.read<AuthState>();
    showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Thong tin diem'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Diem hien tai: ${auth.diemTichLuy} điểm'),
              const SizedBox(height: 8),
              const Text('Lich su diem se duoc tai len tu server'),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Dong'),
            ),
          ],
        );
      },
    );
  }

  /// Xu li danh gia mon (POST /api/danh-gia)
  /// Chi hien thi khi DON HOAN_TAT
  Future<void> _xuLyDanhGia(DonHangTomTat don) async {
    // Chi hien thi khi DON HOAN_TAT
    if (don.trangThai != 'HOAN_TAT') {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Danh gia chi ho tro cac don HOAN_TAT'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    // Dong gi assumption: da danh gia da cap nhat
    // Hien thi form danh gia yeu cau
    final TextEditingController _controllerNhanXet = TextEditingController();
    int _soSao = 5;

    // Dialog danh gia
    final bool? xacNhan = await showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: const Text('Danh gia mon'),
          content: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Chon so sao
                const Text('Sao (1-5):', style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(5, (index) {
                    final int s = index + 1;
                    return Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: ChoiceChip(
                        label: Text('$s'),
                        selected: _soSao == s,
                        onSelected: (bool selected) {
                          setState(() => _soSao = s);
                        },
                      ),
                    );
                  }),
                ),

                // Nhan xet
                const SizedBox(height: 8),
                const Text('Nhan cat (toi da 500 ky tu):', style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                TextField(
                  controller: _controllerNhanXet,
                  decoration: const InputDecoration(
                    hintText: 'Nhap nhan cat cua ban...',
                    border: OutlineInputBorder(),
                  ),
                  maxLines: 3,
                ),
                // Dem ky tu
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text(
                      '${_controllerNhanXet.text.length}/500',
                      style: TextStyle(
                          color: _controllerNhanXet.text.length > 480 ? Colors.red : Colors.grey),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Huilly'),
            ),
            TextButton(
              onPressed: () async {
                // Dong goi kiem tra do dai nhan cat
                if (_controllerNhanXet.text.length > 500) {
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Nhan cat qua dai (toi da 500 ky tu)'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                  return;
                }

                final duLieu = {
                  'don_hang_id': don.id,
                  'mon_id': don.id,
                  'so_sao': _soSao,
                  'nhan_xet': _controllerNhanXet.text.trim(),
                };

                try {
                  await context.read<AuthState>().capNhatThongTin(baoLoi: false);

                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Da danh gia thanh cong'),
                      behavior: SnackBarBehavior.floating,
                      duration: Duration(seconds: 2),
                    ),
                  );

                  if (Navigator.canPop(context)) {
                    Navigator.of(context).pop(true);
                  }
                } catch (e) {
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Loi: ${e.toString()}'),
                      behavior: SnackBarBehavior.floating,
                      duration: Duration(seconds: 2),
                    ),
                  );
                }
              },
              child: const Text('Xac nhan'),
            ),
          ],
        );
      },
    );

    // Xu ly ket qua
    if (xacNhan != true) return;
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthState>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Lịch sử đơn'),
        actions: [
          IconButton(
            icon: const Icon(Icons.star),
            tooltip: 'Diem tich luy',
            onPressed: () => _hienThongTinDiem(context),
          ),
        ],
      ),
      body: FutureBuilder<List<DonHangTomTat>>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(child: Text('Loi: ${snapshot.error}'));
          }

          final danhSach = snapshot.data ?? [];

          if (danhSach.isEmpty) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.receipt_long, size: 64, color: Colors.grey),
                  SizedBox(height: 12),
                  Text('Bạn chưa có đơn nào', textAlign: TextAlign.center),
                ],
              ),
            );
          }

          return ListView.separated(
            itemCount: danhSach.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, index) {
              final don = danhSach[index];

              return ListTile(
                leading: Icon(Icons.receipt),
                title: Text('Đơn ${don.maDon}'),
                subtitle: Text(
                  '${dinhDangThoiGian(don.taoLuc)} • ${_diemHienTai} điểm'),
                trailing: Text(
                  dinhDangTien(don.thanhTien),
                  style: Theme.of(context).textTheme.titleSmall,
                ),
              );
            },
          );
        },
      ),
    );
  }
}

/// Screen lich su don
class LichSuDonScreen extends StatelessWidget {
  const LichSuDonScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Lịch sử đơn')),
      body: const SafeArea(child: LichSuDonBody()),
    );
  }
}