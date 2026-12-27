import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'order_track_screen.dart';
import '../utils/exceptions.dart';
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

  @override
  void initState() {
    super.initState();
    // Khởi tạo future và lấy điểm
    _future = context.read<AuthState>().taiLichSuDon();
    _taiDiem();
  }

  /// Tai lai danh sach don khi nguoi dung bam Thu lai.
  void _thuLai() {
    setState(() {
      _future = context.read<AuthState>().taiLichSuDon();
    });
  }

  /// Tai thong tin diem tu AuthState.
  Future<void> _taiDiem() async {
    try {
      await context.read<AuthState>().capNhatThongTin(baoLoi: false);
    } catch (_) {
      // Loi tai diem khong lam hong man hinh.
    }
  }

  /// Hien thi dialog thong tin diem va lich su giao dich.
  void _hienThongTinDiem(BuildContext context) {
    final auth = context.read<AuthState>();
    final lichSu = auth.lichSuDiem;

    showDialog(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Thông tin điểm'),
          content: SizedBox(
            width: double.maxFinite,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Điểm hiện tại: ${auth.diemTichLuy} điểm',
                  style: Theme.of(dialogContext).textTheme.titleMedium,
                ),
                const SizedBox(height: 16),
                const Text(
                  'Lịch sử giao dịch',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                if (lichSu.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Center(child: Text('Chưa có giao dịch điểm nào.')),
                  )
                else
                  SizedBox(
                    height: 300,
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: lichSu.length,
                      separatorBuilder: (_, _) => const Divider(height: 1),
                      itemBuilder: (context, index) {
                        final giaoDich = lichSu[index];
                        final laDiemCong = giaoDich.thayDoi > 0;
                        final mau = laDiemCong ? Colors.green : Colors.red;
                        final dau = laDiemCong ? '+' : '';

                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(
                            giaoDich.lyDo?.trim().isNotEmpty == true
                                ? giaoDich.lyDo!
                                : 'Giao dịch điểm',
                          ),
                          subtitle: Text(
                            '${dinhDangThoiGian(giaoDich.taoLuc)}'
                            '${giaoDich.donHangId != null ? ' • Đơn #${giaoDich.donHangId}' : ''}',
                          ),
                          trailing: Text(
                            '$dau${giaoDich.thayDoi} điểm',
                            style: TextStyle(
                              color: mau,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Đóng'),
            ),
          ],
        );
      },
    );
  }

  /// Danh gia mot mon trong don hang da hoan tat.
  Future<void> _xuLyDanhGia(DonHangTomTat don) async {
    if (don.trangThai != 'HOAN_TAT') {
      return;
    }

    final auth = context.read<AuthState>();
    final controllerNhanXet = TextEditingController();

    try {
      // Lay chi tiet don hang tu backend.
      final chiTietDon = await auth.taiChiTietDon(don.id);

      // Loai bo mon trung ID, chi giu mon co monId hop le.
      final cacMon = <int, ChiTietDonHang>{};
      for (final chiTiet in chiTietDon.chiTiet) {
        final monId = chiTiet.monId;
        if (monId != null && monId > 0) {
          cacMon.putIfAbsent(monId, () => chiTiet);
        }
      }

      if (!mounted) return;

      if (cacMon.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không tìm thấy món ăn hợp lệ để đánh giá.'),
            behavior: SnackBarBehavior.floating,
          ),
        );
        return;
      }

      int monIdDuocChon = cacMon.keys.first;
      int soSao = 5;
      bool dangGui = false;
      String? loi;

      final ketQua = await showDialog<bool>(
        context: context,
        barrierDismissible: false,
        builder: (dialogContext) {
          return StatefulBuilder(
            builder: (contextDialog, capNhatDialog) {
              return AlertDialog(
                title: const Text('Đánh giá món ăn'),
                content: SizedBox(
                  width: double.maxFinite,
                  child: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Chọn món muốn đánh giá:',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 8),
                        ...cacMon.entries.map((entry) {
                          return RadioListTile<int>(
                            contentPadding: EdgeInsets.zero,
                            value: entry.key,
                            groupValue: monIdDuocChon,
                            title: Text(entry.value.tenMon),
                            subtitle: Text('Số lượng: ${entry.value.soLuong}'),
                            onChanged: dangGui
                                ? null
                                : (value) {
                                    if (value == null) return;
                                    capNhatDialog(() {
                                      monIdDuocChon = value;
                                    });
                                  },
                          );
                        }),
                        const Divider(),
                        const Text(
                          'Chọn số sao:',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          alignment: WrapAlignment.center,
                          spacing: 6,
                          children: List.generate(5, (index) {
                            final sao = index + 1;
                            return ChoiceChip(
                              label: Text('$sao ★'),
                              selected: soSao == sao,
                              onSelected: dangGui
                                  ? null
                                  : (selected) {
                                      if (selected) {
                                        capNhatDialog(() {
                                          soSao = sao;
                                        });
                                      }
                                    },
                            );
                          }),
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Nhận xét (tối đa 500 ký tự):',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 8),
                        TextField(
                          controller: controllerNhanXet,
                          maxLength: 500,
                          maxLines: 3,
                          enabled: !dangGui,
                          decoration: const InputDecoration(
                            hintText: 'Nhập nhận xét của bạn...',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        if (loi != null) ...[
                          const SizedBox(height: 8),
                          Text(
                            loi!,
                            style: TextStyle(
                              color: Theme.of(contextDialog).colorScheme.error,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                actions: [
                  TextButton(
                    onPressed: dangGui
                        ? null
                        : () => Navigator.of(dialogContext).pop(false),
                    child: const Text('Hủy'),
                  ),
                  FilledButton(
                    onPressed: dangGui
                        ? null
                        : () async {
                            capNhatDialog(() {
                              dangGui = true;
                              loi = null;
                            });

                            try {
                              await auth.guiDanhGia(
                                donHangId: don.id,
                                monId: monIdDuocChon,
                                soSao: soSao,
                                nhanXet: controllerNhanXet.text,
                              );

                              if (dialogContext.mounted) {
                                Navigator.of(dialogContext).pop(true);
                              }
                            } on ApiLoiException catch (e) {
                              capNhatDialog(() {
                                dangGui = false;
                                loi = e.code == 'DA_DANH_GIA'
                                    ? 'Món này đã được đánh giá trước đó.'
                                    : thongDiepLoi(e);
                              });
                            } catch (e) {
                              capNhatDialog(() {
                                dangGui = false;
                                loi = thongDiepLoi(e);
                              });
                            }
                          },
                    child: dangGui
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Gửi đánh giá'),
                  ),
                ],
              );
            },
          );
        },
      );

      if (ketQua == true && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Đánh giá đã được gửi thành công.'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Không thể tải chi tiết đơn hàng: ${thongDiepLoi(e)}'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      controllerNhanXet.dispose();
    }
  }

  String _tenTrangThai(String trangThai) {
    const trangThaiHienThi = {
      'CHO_PHA': 'Chờ pha',
      'DANG_PHA': 'Đang pha',
      'HOAN_TAT': 'Hoàn thành',
      'HUY': 'Đã hủy',
    };

    return trangThaiHienThi[trangThai] ?? 'Không xác định';
  }

  @override
  Widget build(BuildContext context) {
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
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.wifi_off, size: 48, color: Colors.grey),
                    const SizedBox(height: 12),
                    Text(
                      thongDiepLoi(snapshot.error!),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: _thuLai,
                      icon: const Icon(Icons.refresh),
                      label: const Text('Thử lại'),
                    ),
                  ],
                ),
              ),
            );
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
                leading: const Icon(Icons.receipt),
                title: Text('Đơn ${don.maDon}'),
                subtitle: Text(
                  '${dinhDangThoiGian(don.taoLuc)} • ${_tenTrangThai(don.trangThai)}',
                ),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => OrderTrackScreen(donHangId: don.id),
                    ),
                  );
                },
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      dinhDangTien(don.thanhTien),
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    if (don.trangThai == 'HOAN_TAT')
                      IconButton(
                        tooltip: 'Đánh giá món ăn',
                        icon: const Icon(Icons.rate_review_outlined),
                        onPressed: () => _xuLyDanhGia(don),
                      ),
                  ],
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
