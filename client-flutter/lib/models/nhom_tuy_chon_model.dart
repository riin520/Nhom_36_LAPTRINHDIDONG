
class NhomTuyChon {
  final int id;
  final String ten;
  final bool batBuoc;
  final bool chonNhieu;
  final int thuTu;
  final List<TuyChon> tuyChon;

  const NhomTuyChon({
    required this.id,
    required this.ten,
    required this.batBuoc,
    required this.chonNhieu,
    required this.thuTu,
    required this.tuyChon,
  });

  factory NhomTuyChon.fromJson(Map<String, dynamic> json) {
    final raw = json['tuy_chon'];

    return NhomTuyChon(
      id: _toInt(json['id']),
      ten: json['ten'] as String? ?? '',
      batBuoc: _toBool(json['bat_buoc']),
      chonNhieu: _toBool(json['chon_nhieu']),
      thuTu: _toInt(json['thu_tu']),
      tuyChon: raw is List
          ? raw
              .whereType<Map<String, dynamic>>()
              .map(TuyChon.fromJson)
              .toList()
          : [],
    );
  }

  static int _toInt(dynamic value) {
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  static bool _toBool(dynamic value) {
    return value == true || value == 1 || value == 'true';
  }
}

class TuyChon {
  final int id;
  final String ten;
  final int phuThu;
  final bool macDinh;

  const TuyChon({
    required this.id,
    required this.ten,
    required this.phuThu,
    required this.macDinh,
  });

  factory TuyChon.fromJson(Map<String, dynamic> json) {
    return TuyChon(
      id: _toInt(json['id']),
      ten: json['ten'] as String? ?? '',
      phuThu: _toInt(json['phu_thu']),
      macDinh: _toBool(json['mac_dinh']),
    );
  }

  static int _toInt(dynamic value) {
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  static bool _toBool(dynamic value) {
    return value == true || value == 1 || value == 'true';
  }
}
