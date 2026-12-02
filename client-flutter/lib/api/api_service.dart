import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import '../utils/exceptions.dart';

/// Lop goi API duy nhat cua app client.
///
/// - `baseUrl` lay tu `--dart-define=API_BASE=...`, mac dinh `http://10.0.2.2:3000`
///   (10.0.2.2 la dia chi may host nhin tu Android emulator).
/// - Moi request deu co timeout 90 giay.
/// - Body luon duoc giai ma bang `utf8.decode(res.bodyBytes)` de khong loi tieng Viet.
/// - Loi duoc phan loai: [PhienHetHanException] (401 khi da co token),
///   [MangLoiException] (timeout / mat ket noi), [ApiLoiException] (loi nghiep vu tu server).
class ApiService {
  ApiService({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        baseUrl = baseUrl ?? apiBaseUrl;

  /// Ghi de khi chay: flutter run --dart-define=API_BASE=http://192.168.1.10:3000
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'http://10.0.2.2:3000',
  );

  static const Duration thoiGianCho = Duration(seconds: 90);

  final http.Client _client;
  final String baseUrl;

  String? _token;

  /// Duoc [AuthState] gan vao de xu ly 401 tap trung (xoa token + thong bao).
  Future<void> Function()? khiHetPhien;

  bool get daCoToken => _token != null;

  void datToken(String? token) => _token = token;

  Future<dynamic> get(String duongDan) => _gui('GET', duongDan);

  Future<dynamic> post(
    String duongDan, {
    Map<String, dynamic>? duLieu,
    bool guiKemToken = true,
  }) =>
      _gui('POST', duongDan, duLieu: duLieu, guiKemToken: guiKemToken);

  Future<dynamic> _gui(
    String phuongThuc,
    String duongDan, {
    Map<String, dynamic>? duLieu,
    bool guiKemToken = true,
  }) async {
    final uri = Uri.parse('$baseUrl$duongDan');
    final token = guiKemToken ? _token : null;

    final headers = <String, String>{'Accept': 'application/json'};
    if (duLieu != null) headers['Content-Type'] = 'application/json; charset=utf-8';
    if (token != null) headers['Authorization'] = 'Bearer $token';

    http.Response phanHoi;
    try {
      final request = http.Request(phuongThuc, uri);
      request.headers.addAll(headers);
      if (duLieu != null) request.body = jsonEncode(duLieu);

      final stream = await _client.send(request).timeout(thoiGianCho);
      phanHoi = await http.Response.fromStream(stream).timeout(thoiGianCho);
    } on TimeoutException {
      throw const MangLoiException('Máy chủ không phản hồi. Vui lòng thử lại.');
    } on SocketException {
      throw const MangLoiException('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    } on http.ClientException {
      throw const MangLoiException('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    }

    final body = _giaiMaBody(phanHoi);

    // 401 khi request da gui kem token => phien het han (khong phai sai mat khau).
    if (phanHoi.statusCode == 401 && token != null) {
      _token = null;
      final xuLy = khiHetPhien;
      if (xuLy != null) await xuLy();
      throw const PhienHetHanException();
    }

    if (phanHoi.statusCode >= 200 && phanHoi.statusCode < 300) {
      return body;
    }

    final (code, message) = _docLoi(body);
    throw ApiLoiException(
      code: code,
      message: message ?? 'Đã xảy ra lỗi (HTTP ${phanHoi.statusCode})',
      statusCode: phanHoi.statusCode,
    );
  }

  dynamic _giaiMaBody(http.Response phanHoi) {
    if (phanHoi.bodyBytes.isEmpty) return null;
    try {
      final text = utf8.decode(phanHoi.bodyBytes);
      if (text.trim().isEmpty) return null;
      return jsonDecode(text);
    } on FormatException {
      return null;
    }
  }

  (String?, String?) _docLoi(dynamic body) {
    if (body is Map<String, dynamic>) {
      final error = body['error'];
      if (error is Map<String, dynamic>) {
        final code = error['code'];
        final message = error['message'];
        return (code is String ? code : null, message is String ? message : null);
      }
      final message = body['message'];
      if (message is String) return (null, message);
    }
    return (null, null);
  }
}
