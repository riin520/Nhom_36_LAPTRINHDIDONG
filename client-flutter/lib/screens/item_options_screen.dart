import '../models/cart_item.dart';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/cart_model.dart';
import '../models/mon_model.dart';
import '../models/nhom_tuy_chon_model.dart';
import '../models/topping_model.dart';

class ItemOptionsScreen extends StatefulWidget {
  const ItemOptionsScreen({super.key, required this.mon, this.itemCanSua});

  final Mon mon;
  final CartItem? itemCanSua;

  @override
  State<ItemOptionsScreen> createState() => _ItemOptionsScreenState();
}

class _ItemOptionsScreenState extends State<ItemOptionsScreen> {
  final Map<int, Set<int>> _luaChon = {};
  final Set<int> _toppingDaChon = {};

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
      _toppingDaChon.addAll(
        itemCu.topping_id.where(
          (id) => mon.topping.any((item) => item.id == id),
        ),
      );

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

  List<Topping> get _danhSachTopping {
    return mon.topping
        .where((item) => _toppingDaChon.contains(item.id))
        .toList();
  }

  int get _phuThu {
    final tienTuyChon = _danhSachTuyChon.fold<int>(
      0,
      (tong, item) => tong + item.phuThu,
    );

    final tienTopping = _danhSachTopping.fold<int>(
      0,
      (tong, item) => tong + item.gia,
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
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: mon.topping.map((item) {
                final selected = _toppingDaChon.contains(item.id);

                final giaText = item.gia > 0
                    ? ' (+${_dinhDangTien(item.gia)})'
                    : '';

                return FilterChip(
                  label: Text('${item.ten}$giaText'),
                  selected: selected,
                  onSelected: (value) {
                    setState(() {
                      if (value) {
                        _toppingDaChon.add(item.id);
                      } else {
                        _toppingDaChon.remove(item.id);
                      }
                    });
                  },
                );
              }).toList(),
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
                    icon: Icon(
                      widget.itemCanSua != null
                          ? Icons.save_outlined
                          : Icons.add_shopping_cart,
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
