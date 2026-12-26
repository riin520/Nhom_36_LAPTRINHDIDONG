import '../models/cart_item.dart';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/cart_model.dart';
import '../models/mon_model.dart';
import '../models/nhom_tuy_chon_model.dart';

class ItemOptionsScreen extends StatefulWidget {
  const ItemOptionsScreen({super.key, required this.mon, this.itemCanSua});

  final Mon mon;
  final CartItem? itemCanSua;

  @override
  State<ItemOptionsScreen> createState() => _ItemOptionsScreenState();
}

class _ItemOptionsScreenState extends State<ItemOptionsScreen> {
  final Map<int, Set<int>> _luaChon = {};
  final Map<int, int> _soLuongTopping = {};

  final TextEditingController _ghiChuController = TextEditingController();

  int _soLuong = 1;

  Mon get mon => widget.mon;

  @override
  void initState() {
    super.initState();

    final itemCu = widget.itemCanSua;

    if (itemCu != null) {
      // Khôi phục các tùy chọn đã chọn.
      for (final nhom in mon.nhomTuyChon) {
        _luaChon[nhom.id] = itemCu.tuy_chon_id
            .where((id) => nhom.tuyChon.any((item) => item.id == id))
            .toSet();
      }

      // Khôi phục topping, ghi chú và số lượng.
      if (itemCu.topping_chon.isNotEmpty) {
        for (final topping in itemCu.topping_chon) {
          if (mon.topping.any((item) => item.id == topping.id)) {
            _soLuongTopping[topping.id] = topping.so_luong.clamp(1, 5);
          }
        }
      } else {
        // Tương thích với các dòng giỏ hàng cũ chưa có số lượng topping.
        for (final id in itemCu.topping_id) {
          if (mon.topping.any((item) => item.id == id)) {
            _soLuongTopping[id] = 1;
          }
        }
      }

      _ghiChuController.text = itemCu.ghi_chu;
      _soLuong = itemCu.so_luong.clamp(1, 99);
      return;
    }

    // Chế độ thêm món: giữ nguyên tùy chọn mặc định từ backend.
    for (final nhom in mon.nhomTuyChon) {
      final macDinh = nhom.tuyChon
          .where((item) => item.macDinh)
          .map((item) => item.id)
          .toList();

      if (!nhom.chonNhieu && macDinh.length > 1) {
        _luaChon[nhom.id] = {macDinh.first};
      } else {
        _luaChon[nhom.id] = macDinh.toSet();
      }
    }
  }

  @override
  void dispose() {
    _ghiChuController.dispose();
    super.dispose();
  }

  List<TuyChon> get _danhSachTuyChon {
    final result = <TuyChon>[];

    for (final nhom in mon.nhomTuyChon) {
      final ids = _luaChon[nhom.id] ?? {};

      result.addAll(nhom.tuyChon.where((item) => ids.contains(item.id)));
    }

    return result;
  }

  List<ToppingTrongGio> get _danhSachTopping {
    return mon.topping
        .where((item) => _soLuongTopping.containsKey(item.id))
        .map(
          (item) => ToppingTrongGio(
            id: item.id,
            ten: item.ten,
            gia: item.gia,
            so_luong: _soLuongTopping[item.id]!,
          ),
        )
        .toList();
  }

  int get _phuThu {
    final tienTuyChon = _danhSachTuyChon.fold<int>(
      0,
      (tong, item) => tong + item.phuThu,
    );

    final tienTopping = _danhSachTopping.fold<int>(
      0,
      (tong, item) => tong + item.thanhTien,
    );

    return tienTuyChon + tienTopping;
  }

  int get _donGia => mon.gia + _phuThu;

  int get _tongTien => _donGia * _soLuong;

  String _dinhDangTien(int value) {
    final text = value.toString();
    final buffer = StringBuffer();

    for (int i = 0; i < text.length; i++) {
      if (i > 0 && (text.length - i) % 3 == 0) {
        buffer.write('.');
      }
      buffer.write(text[i]);
    }

    return '${buffer.toString()} đ';
  }

  void _chonTuyChon(NhomTuyChon nhom, TuyChon item) {
    setState(() {
      final selected = _luaChon.putIfAbsent(nhom.id, () => <int>{});

      if (nhom.chonNhieu) {
        if (selected.contains(item.id)) {
          selected.remove(item.id);
        } else {
          selected.add(item.id);
        }
      } else {
        selected
          ..clear()
          ..add(item.id);
      }
    });
  }

  bool _kiemTraTuyChon() {
    for (final nhom in mon.nhomTuyChon) {
      if (!nhom.batBuoc) continue;

      final selected = _luaChon[nhom.id] ?? {};

      if (selected.isEmpty) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Vui lòng chọn ${nhom.ten}.')));
        return false;
      }
    }

    return true;
  }

  void _themVaoGio() {
    if (mon.hetHang) return;

    if (!_kiemTraTuyChon()) return;

    final cart = context.read<CartModel>();
    final itemCu = widget.itemCanSua;

    if (itemCu != null) {
      final thanhCong = cart.capNhatMonTrongGio(
        itemId: itemCu.id,
        mon: mon,
        tuyChon: _danhSachTuyChon,
        topping: _danhSachTopping,
        soLuong: _soLuong,
        ghiChu: _ghiChuController.text,
      );

      if (!thanhCong) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không thể cập nhật món trong giỏ hàng.'),
          ),
        );
        return;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Đã cập nhật món trong giỏ hàng.'),
          duration: Duration(seconds: 2),
        ),
      );

      Navigator.pop(context);
      return;
    }

    // Chế độ thêm món mới.
    cart.themMonTuyChinhVaoGio(
      mon: mon,
      tuyChon: _danhSachTuyChon,
      topping: _danhSachTopping,
      soLuong: _soLuong,
      ghiChu: _ghiChuController.text,
    );

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Đã thêm món vào giỏ hàng.'),
        duration: Duration(seconds: 2),
      ),
    );

    Navigator.pop(context);
  }

  Widget _xayDungNhomTuyChon(NhomTuyChon nhom) {
    final selected = _luaChon[nhom.id] ?? {};

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    nhom.ten,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                if (nhom.batBuoc)
                  const Text(
                    'Bắt buộc',
                    style: TextStyle(color: Colors.red, fontSize: 12),
                  )
                else
                  const Text(
                    'Không bắt buộc',
                    style: TextStyle(color: Colors.grey, fontSize: 12),
                  ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              nhom.chonNhieu ? 'Có thể chọn nhiều' : 'Chỉ được chọn một',
              style: const TextStyle(color: Colors.grey, fontSize: 12),
            ),
            const SizedBox(height: 10),
            if (nhom.tuyChon.isEmpty)
              const Text('Chưa có tùy chọn.')
            else
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: nhom.tuyChon.map((item) {
                  final isSelected = selected.contains(item.id);

                  final giaText = item.phuThu > 0
                      ? ' (+${_dinhDangTien(item.phuThu)})'
                      : '';

                  return nhom.chonNhieu
                      ? FilterChip(
                          label: Text('${item.ten}$giaText'),
                          selected: isSelected,
                          onSelected: (_) {
                            _chonTuyChon(nhom, item);
                          },
                        )
                      : ChoiceChip(
                          label: Text('${item.ten}$giaText'),
                          selected: isSelected,
                          onSelected: (_) {
                            _chonTuyChon(nhom, item);
                          },
                        );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }

  Widget _xayDungTopping() {
    if (mon.topping.isEmpty) {
      return const SizedBox.shrink();
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Topping thêm',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            ...mon.topping.map((item) {
              final soLuong = _soLuongTopping[item.id] ?? 0;

              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.ten),
                          Text(
                            '${_dinhDangTien(item.gia)} / phần'
                            '${soLuong > 0 ? ' · Thành tiền: ${_dinhDangTien(item.gia * soLuong)}' : ''}',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.grey.shade600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: soLuong > 0
                          ? () {
                              setState(() {
                                if (soLuong == 1) {
                                  _soLuongTopping.remove(item.id);
                                } else {
                                  _soLuongTopping[item.id] = soLuong - 1;
                                }
                              });
                            }
                          : null,
                      icon: const Icon(Icons.remove_circle_outline),
                    ),
                    SizedBox(
                      width: 24,
                      child: Text(
                        '$soLuong',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                    IconButton(
                      onPressed: soLuong < 5
                          ? () {
                              setState(() {
                                _soLuongTopping[item.id] = soLuong + 1;
                              });
                            }
                          : null,
                      icon: const Icon(Icons.add_circle_outline),
                    ),
                  ],
                ),
              );
            }),
            const SizedBox(height: 4),
            Text(
              'Mỗi loại topping được chọn tối đa 5 phần.',
              style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
            ),
          ],
        ),
      ),
    );
  }

  Widget _xayDungSoLuong() {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            const Expanded(
              child: Text(
                'Số lượng',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
            ),
            IconButton(
              onPressed: _soLuong > 1
                  ? () {
                      setState(() => _soLuong--);
                    }
                  : null,
              icon: const Icon(Icons.remove_circle_outline),
            ),
            Text(
              '$_soLuong',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            IconButton(
              onPressed: _soLuong < 99
                  ? () {
                      setState(() => _soLuong++);
                    }
                  : null,
              icon: const Icon(Icons.add_circle_outline),
            ),
          ],
        ),
      ),
    );
  }

  Widget _xayDungGhiChu() {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Ghi chú cho món',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _ghiChuController,
              maxLines: 3,
              maxLength: 200,
              decoration: const InputDecoration(
                hintText: 'Ví dụ: Ít ngọt, không đá...',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(mon.ten)),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  mon.ten,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Giá gốc: ${_dinhDangTien(mon.gia)}',
                  style: const TextStyle(fontSize: 16),
                ),
                if (mon.hetHang)
                  const Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Text(
                      'Món hiện đã hết hàng.',
                      style: TextStyle(
                        color: Colors.red,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                const SizedBox(height: 16),
                ...mon.nhomTuyChon.map(_xayDungNhomTuyChon),
                _xayDungTopping(),
                _xayDungSoLuong(),
                _xayDungGhiChu(),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surface,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 8,
                    offset: const Offset(0, -2),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text(
                          'Tổng cộng',
                          style: TextStyle(color: Colors.grey),
                        ),
                        Text(
                          _dinhDangTien(_tongTien),
                          style: const TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  ElevatedButton.icon(
                    onPressed: mon.hetHang ? null : _themVaoGio,
                    icon: widget.itemCanSua != null
                        ? const Icon(Icons.save_outlined)
                        : SizedBox(
                            width: 30,
                            height: 30,
                            child: Stack(
                              clipBehavior: Clip.none,
                              children: [
                                const Positioned(
                                  left: 0,
                                  bottom: 0,
                                  child: Icon(Icons.local_cafe, size: 25),
                                ),
                                Positioned(
                                  right: -2,
                                  top: -3,
                                  child: Container(
                                    decoration: BoxDecoration(
                                      color: Theme.of(context)
                                          .colorScheme
                                          .primary,
                                      shape: BoxShape.circle,
                                    ),
                                    padding: const EdgeInsets.all(2),
                                    child: Icon(
                                      Icons.add,
                                      size: 13,
                                      color: Theme.of(context)
                                          .colorScheme
                                          .onPrimary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                    label: Text(
                      widget.itemCanSua != null
                          ? 'Lưu thay đổi'
                          : 'Thêm vào giỏ',
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
