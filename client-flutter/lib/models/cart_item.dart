/// CartItem chua du lieu mon trong gio hang.
/// - mon_id: ID mon
/// - ten: Ten mon (snapshot)
/// - mon_chi_nhanh_id: ID mon theo chi nhang
/// - tuy_chon_id: Danh sach ID tuy chon da chon (size, ice, v.v.)
/// - topping_id: Danh sach ID topping da chon
/// - so_luong: So luong (1..99)
/// - ghi_chu: Ghi chu cho mon
/// - gia: Gia goc don vi (BIGINT tu server)
/// - thanh_tien: Thanh tien = (don_gia + phu_thu) * so_luong
class CartItem {
  final int mon_id;
  final String ten;
  final int? mon_chi_nhanh_id;
  final List<int> tuy_chon_id;
  final List<int> topping_id;
  final int so_luong;
  final String ghi_chu;
  final int gia;
  final int thanh_tien;

  CartItem({
    required this.mon_id,
    required this.ten,
    required this.mon_chi_nhanh_id,
    required this.tuy_chon_id,
    required this.topping_id,
    required this.so_luong,
    required this.ghi_chu,
    required this.gia,
    required this.thanh_tien,
  });

  /// Tạo CartItem rỗng
  factory CartItem.rong() {
    return CartItem(
      mon_id: 0,
      ten: '',
      mon_chi_nhanh_id: null,
      tuy_chon_id: [],
      topping_id: [],
      so_luong: 1,
      ghi_chu: '',
      gia: 0,
      thanh_tien: 0,
    );
  }

  /// Tạo bản sao với các thay đổi
  CartItem copyWith({
    int? mon_id,
    String? ten,
    int? mon_chi_nhanh_id,
    List<int>? tuy_chon_id,
    List<int>? topping_id,
    int? so_luong,
    String? ghi_chu,
    int? gia,
    int? thanh_tien,
  }) {
    return CartItem(
      mon_id: mon_id ?? this.mon_id,
      ten: ten ?? this.ten,
      mon_chi_nhanh_id: mon_chi_nhanh_id ?? this.mon_chi_nhanh_id,
      tuy_chon_id: tuy_chon_id ?? this.tuy_chon_id,
      topping_id: topping_id ?? this.topping_id,
      so_luong: so_luong ?? this.so_luong,
      ghi_chu: ghi_chu ?? this.ghi_chu,
      gia: gia ?? this.gia,
      thanh_tien: thanh_tien ?? this.thanh_tien,
    );
  }
}