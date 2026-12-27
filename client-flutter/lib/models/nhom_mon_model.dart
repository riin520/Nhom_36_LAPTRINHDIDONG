/// Model nhóm món theo đề INT4211.
/// - id, ten UNIQUE, thu_tu, dang_hien
class NhomMon {
  final int id;
  final String ten;
  final int thuTu;
  final bool dangHien;

  const NhomMon({
    required this.id,
    required this.ten,
    required this.thuTu,
    required this.dangHien,
  });

  factory NhomMon.fromJson(Map<String, dynamic> json) {
    return NhomMon(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      ten: json['ten'] as String? ?? '',
      thuTu: json['thu_tu'] is int
          ? json['thu_tu']
          : int.parse(json['thu_tu'].toString()),
      dangHien:
          json['dang_hien'] == true ||
          json['dang_hien'] == 'true' ||
          json['dang_hien'] == 1,
    );
  }

  List<NhomMon> toList(dynamic body) {
    final raw = body is Map<String, dynamic> ? body['nhom_mon'] : body;
    if (raw is! List) return [];
    return raw
        .whereType<Map<String, dynamic>>()
        .map((e) => NhomMon.fromJson(e))
        .toList();
  }
}
