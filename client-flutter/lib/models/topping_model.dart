/// Model topping của món ăn.
/// Dữ liệu được lấy từ API GET /api/menu.
class Topping {
  final int id;
  final String ten;
  final int gia;

  const Topping({
    required this.id,
    required this.ten,
    required this.gia,
  });

  factory Topping.fromJson(Map<String, dynamic> json) {
    return Topping(
      id: _toInt(json['id']),
      ten: json['ten'] as String? ?? '',
      gia: _toInt(json['gia']),
    );
  }

  static int _toInt(dynamic value) {
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  static List<Topping> toList(dynamic raw) {
    if (raw is! List) return [];

    return raw
        .whereType<Map<String, dynamic>>()
        .map(Topping.fromJson)
        .toList();
  }
}