import 'package:uuid/uuid.dart';

/// Một topping đã được chọn cho một dòng món trong giỏ hàng.
class ToppingTrongGio {
  final int id;
  final String ten;
  final int gia;
  final int so_luong;

  const ToppingTrongGio({
    required this.id,
    required this.ten,
    required this.gia,
    required this.so_luong,
  }) : assert(so_luong >= 1 && so_luong <= 5);

  /// Tổng tiền của topping theo số lượng đã chọn.
  int get thanhTien => gia * so_luong;

  ToppingTrongGio copyWith({int? id, String? ten, int? gia, int? so_luong}) {
    return ToppingTrongGio(
      id: id ?? this.id,
      ten: ten ?? this.ten,
      gia: gia ?? this.gia,
      so_luong: so_luong ?? this.so_luong,
    );
  }
}

/// Model lưu một món trong giỏ hàng.
class CartItem {
  final String id;
  final int mon_id;
  final String ten;
  final int? mon_chi_nhanh_id;

  final List<int> tuy_chon_id;
  final List<int> topping_id;

  final List<String> tuy_chon_ten;
  final List<String> topping_ten;

  /// Chi tiết topping và số lượng riêng của từng topping.
  final List<ToppingTrongGio> topping_chon;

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
    this.topping_chon = const [],
    required this.so_luong,
    required this.ghi_chu,
    required this.gia,
    this.phu_thu = 0,
    required this.thanh_tien,
  }) : id = id ?? const Uuid().v4();

  factory CartItem.rong() {
    return CartItem(
      mon_id: 0,
      ten: '',
      mon_chi_nhanh_id: null,
      tuy_chon_id: const [],
      topping_id: const [],
      tuy_chon_ten: const [],
      topping_ten: const [],
      topping_chon: const [],
      so_luong: 1,
      ghi_chu: '',
      gia: 0,
      phu_thu: 0,
      thanh_tien: 0,
    );
  }

  CartItem copyWith({
    String? id,
    int? mon_id,
    String? ten,
    int? mon_chi_nhanh_id,
    List<int>? tuy_chon_id,
    List<int>? topping_id,
    List<String>? tuy_chon_ten,
    List<String>? topping_ten,
    List<ToppingTrongGio>? topping_chon,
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
      topping_chon: topping_chon ?? this.topping_chon,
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
