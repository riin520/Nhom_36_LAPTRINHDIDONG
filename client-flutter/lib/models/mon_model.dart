/// Model món ăn theo đề INT4211.
/// - Thuộc nhóm (nhom_mon_id)
/// - Có dòng theo chi nhánh (mon_chi_nhanh: gia_co_ban, het_hang)
/// - Anh URL từ server (http(s)://)
/// - Diem_tb có thể null (trung bình các đánh giá)
class Mon {
  final int id;
  final int? nhomMonId;
  final String ten;
  final String? moTa;
  final String? anhUrl;
  final int gia; // BIGINT, đồng
  final bool hetHang;
  final double? diemTb; // có thể null
  final int soDanhGia;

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
  });

  factory Mon.fromJson(Map<String, dynamic> json) {
    return Mon(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      nhomMonId: json['nhom_mon_id'] == null
          ? null
          : (json['nhom_mon_id'] is int
              ? json['nhom_mon_id']
              : int.parse(json['nhom_mon_id'].toString())),
      ten: json['ten'] as String? ?? '',
      moTa: json['mo_ta'] as String?,
      anhUrl: json['anh_url'] as String?,
      gia: json['gia_co_ban'] is int
          ? json['gia_co_ban']
          : int.parse(json['gia_co_ban'].toString()),
      hetHang: json['het_hang'] == true ||
          json['het_hang'] == 'true' ||
          json['het_hang'] == 1,
      diemTb: json['diem_tb'] is num
          ? (json['diem_tb'] as num).toDouble()
          : null,
      soDanhGia: json['so_danh_gia'] is int
          ? json['so_danh_gia']
          : int.parse(json['so_danh_gia'].toString()),
    );
  }

  List<Mon> toList(dynamic body) {
    final raw = body is Map<String, dynamic> ? body['mon'] : body;
    if (raw is! List) return [];
    return raw.whereType<Map<String, dynamic>>().map((e) => Mon.fromJson(e)).toList();
  }

  int get giaHienThi => hetHang ? 0 : gia;

  String getTenVuaNenHienThi() {
    if (hetHang) return '$ten (Hết hàng)';
    return ten;
  }
}