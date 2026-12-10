
import 'nhom_tuy_chon_model.dart';
import 'topping_model.dart';

/// Model món ăn theo đề INT4211.
/// Dữ liệu được lấy từ API GET /api/menu.
class Mon {
  final int id;
  final int? nhomMonId;
  final String ten;
  final String? moTa;
  final String? anhUrl;
  final int gia;
  final bool hetHang;
  final double? diemTb;
  final int soDanhGia;

  /// Các nhóm tuỳ chọn của món: size, đường, đá...
  final List<NhomTuyChon> nhomTuyChon;

  /// Các topping có thể thêm vào món.
  final List<Topping> topping;

  const Mon({
    required this.id,
    required this.nhomMonId,
    required this.ten,
    required this.moTa,
    required this.anhUrl,
    required this.gia,
    required this.hetHang,
    required this.diemTb,
    required this.soDanhGia,
    this.nhomTuyChon = const [],
    this.topping = const [],
  });

  factory Mon.fromJson(Map<String, dynamic> json) {
    final rawNhomTuyChon = json['nhom_tuy_chon'];
    final rawTopping = json['topping'];

    return Mon(
      id: _toInt(json['id']),
      nhomMonId: json['nhom_mon_id'] == null
          ? null
          : _toInt(json['nhom_mon_id']),
      ten: json['ten'] as String? ?? '',
      moTa: json['mo_ta'] as String?,
      anhUrl: json['anh_url'] as String?,

      // API menu trả về trường gia.
      // Giữ gia_co_ban làm phương án tương thích dữ liệu cũ.
      gia: _toInt(json['gia'] ?? json['gia_co_ban']),

      hetHang: _toBool(json['het_hang']),

      diemTb: json['diem_tb'] is num
          ? (json['diem_tb'] as num).toDouble()
          : double.tryParse(json['diem_tb']?.toString() ?? ''),

      // API menu trả về so_luot_danh_gia.
      // Giữ so_danh_gia làm phương án tương thích dữ liệu cũ.
      soDanhGia: _toInt(
        json['so_luot_danh_gia'] ?? json['so_danh_gia'],
      ),

      nhomTuyChon: rawNhomTuyChon is List
          ? rawNhomTuyChon
              .whereType<Map<String, dynamic>>()
              .map(NhomTuyChon.fromJson)
              .toList()
          : [],

      topping: Topping.toList(rawTopping),
    );
  }

  /// Chuyển danh sách JSON thành danh sách món.
  List<Mon> toList(dynamic body) {
    final raw = body is Map<String, dynamic> ? body['mon'] : body;

    if (raw is! List) return [];

    return raw
        .whereType<Map<String, dynamic>>()
        .map(Mon.fromJson)
        .toList();
  }

  static int _toInt(dynamic value) {
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  static bool _toBool(dynamic value) {
    return value == true || value == 'true' || value == 1;
  }

  /// Giá hiển thị; món hết hàng không được phép đặt.
  int get giaHienThi => hetHang ? 0 : gia;

  String getTenVuaNenHienThi() {
    if (hetHang) return '$ten (Hết hàng)';
    return ten;
  }
}
