/// Một giao dịch cộng hoặc trừ điểm tích lũy của khách hàng.
class LichSuDiem {
  const LichSuDiem({
    required this.id,
    required this.thayDoi,
    this.donHangId,
    this.lyDo,
    this.taoLuc,
  });

  final int id;
  final int? donHangId;

  /// Điểm cộng là số dương, điểm trừ là số âm.
  final int thayDoi;

  final String? lyDo;
  final DateTime? taoLuc;

  factory LichSuDiem.tuJson(Map<String, dynamic> json) {
    return LichSuDiem(
      id: int.tryParse('${json['id']}') ?? 0,
      donHangId: json['don_hang_id'] == null
          ? null
          : int.tryParse('${json['don_hang_id']}'),
      thayDoi: int.tryParse('${json['thay_doi']}') ?? 0,
      lyDo: json['ly_do']?.toString(),
      taoLuc: json['tao_luc'] == null
          ? null
          : DateTime.tryParse('${json['tao_luc']}'),
    );
  }

  static List<LichSuDiem> tuDanhSach(dynamic duLieu) {
    if (duLieu is! List) return [];

    return duLieu
        .whereType<Map<String, dynamic>>()
        .map(LichSuDiem.tuJson)
        .toList();
  }
}
