import 'package:cafeclient/utils/validators.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('kiemTraSdt', () {
    test('chap nhan so bat dau bang 0 gom 10-11 chu so', () {
      expect(kiemTraSdt('0900000101'), isNull);
      expect(kiemTraSdt('09000001010'), isNull); // 11 chu so
      expect(kiemTraSdt(' 0900000101 '), isNull);
    });

    test('tu choi so sai dinh dang', () {
      expect(kiemTraSdt(''), isNotNull);
      expect(kiemTraSdt(null), isNotNull);
      expect(kiemTraSdt('900000101'), isNotNull);
      expect(kiemTraSdt('090000010'), isNotNull); // chi 9 chu so
      expect(kiemTraSdt('0900000101a'), isNotNull);
      expect(kiemTraSdt('090000010100'), isNotNull);
    });
  });

  group('kiemTraMatKhau', () {
    test('toi thieu 6 ky tu', () {
      expect(kiemTraMatKhau('123456'), isNull);
      expect(kiemTraMatKhau('12345'), isNotNull);
      expect(kiemTraMatKhau(''), isNotNull);
    });
  });

  group('kiemTraHoTen', () {
    test('bat buoc va khong qua ngan', () {
      expect(kiemTraHoTen('Nguyễn Văn A'), isNull);
      expect(kiemTraHoTen('   '), isNotNull);
      expect(kiemTraHoTen('A'), isNotNull);
    });
  });

  group('kiemTraEmail', () {
    test('tuy chon nhung dung dinh dang khi co', () {
      expect(kiemTraEmail(''), isNull);
      expect(kiemTraEmail('a@b.com'), isNull);
      expect(kiemTraEmail('khong-phai-email'), isNotNull);
    });
  });
}
