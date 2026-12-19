import 'package:uuid/uuid.dart';

/// Model lưu một món ăn trong giỏ hàng.
///
/// - mon_id: ID món ăn.
/// - ten: Tên món ăn tại thời điểm thêm vào giỏ.
/// - mon_chi_nhanh_id: ID món theo chi nhánh.
/// - tuy_chon_id: Danh sách ID tùy chọn.
/// - topping_id: Danh sách ID topping.
/// - tuy_chon_ten: Tên các tùy chọn đã chọn.
/// - topping_ten: Tên các topping đã chọn.
/// - so_luong: Số lượng món.
/// - ghi_chu: Ghi chú riêng cho món.
/// - gia: Giá gốc của món.
/// - phu_thu: Tổng phụ thu trên một đơn vị món.
/// - thanh_tien: (gia + phu_thu) * so_luong.
class CartItem {
  final String id;
  final int mon_id;
  final String ten;
  final int? mon_chi_nhanh_id;

  final List<int> tuy_chon_id;
  final List<int> topping_id;

  final List<String> tuy_chon_ten;
  final List<String> topping_ten;

  final int so_luong;
  final String ghi_chu;

  final int gia;
  final int phu_thu;
  final int thanh_tien;

  CartItem({
    String? id,
    required this.mon_id,
    required this.ten,
    required this.mon_chi_nhanh_id,
    this.tuy_chon_id = const [],
    this.topping_id = const [],
    this.tuy_chon_ten = const [],
    this.topping_ten = const [],
    required this.so_luong,
    required this.ghi_chu,
    required this.gia,
    this.phu_thu = 0,
    required this.thanh_tien,
  }) : id = id ?? const Uuid().v4();

  /// Tạo một CartItem rỗng.
  factory CartItem.rong() {
    return CartItem(
      mon_id: 0,
      ten: '',
      mon_chi_nhanh_id: null,
      tuy_chon_id: const [],
      topping_id: const [],
      tuy_chon_ten: const [],
      topping_ten: const [],
      so_luong: 1,
      ghi_chu: '',
      gia: 0,
      phu_thu: 0,
      thanh_tien: 0,
    );
  }

  /// Tạo bản sao với các thuộc tính được thay đổi.
  CartItem copyWith({
    String? id,
    int? mon_id,
    String? ten,
    int? mon_chi_nhanh_id,
    List<int>? tuy_chon_id,
    List<int>? topping_id,
    List<String>? tuy_chon_ten,
    List<String>? topping_ten,
    int? so_luong,
    String? ghi_chu,
    int? gia,
    int? phu_thu,
    int? thanh_tien,
  }) {
    return CartItem(
      id: id ?? this.id,
      mon_id: mon_id ?? this.mon_id,
      ten: ten ?? this.ten,
      mon_chi_nhanh_id: mon_chi_nhanh_id ?? this.mon_chi_nhanh_id,
      tuy_chon_id: tuy_chon_id ?? this.tuy_chon_id,
      topping_id: topping_id ?? this.topping_id,
      tuy_chon_ten: tuy_chon_ten ?? this.tuy_chon_ten,
      topping_ten: topping_ten ?? this.topping_ten,
      so_luong: so_luong ?? this.so_luong,
      ghi_chu: ghi_chu ?? this.ghi_chu,
      gia: gia ?? this.gia,
      phu_thu: phu_thu ?? this.phu_thu,
      thanh_tien: thanh_tien ?? this.thanh_tien,
    );
  }

  /// Giá bán của một đơn vị món, đã bao gồm phụ thu.
  int get donGia => gia + phu_thu;
}
