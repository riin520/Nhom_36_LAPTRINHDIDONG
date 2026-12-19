import 'package:flutter/material.dart';

/// Widget hien thi 3 trang thai: Loading / Data / Error.
/// Sử dụng builder pattern de tuong tu UI theo trang thai.
class AsyncView extends StatelessWidget {
  final TrangThai _trangThai;
  final Widget? _builderData;
  final Widget? _builderError;
  final Widget? _builderLoading;

  /// Goi cung cap trang thai ban dau.
  const AsyncView.trangDau({
    this._trangThai = TrangThai.loading,
    Widget? builderLoading,
    Widget? builderError,
    Widget? builderData,
    super.key,
  }) : _builderLoading = builderLoading,
       _builderError = builderError,
       _builderData = builderData;

  /// Goi voi trang thai da dinh nghia.
  const AsyncView({
    required TrangThai trangThai,
    Widget? builderLoading,
    Widget? builderError,
    Widget? builderData,
    super.key,
  }) : _trangThai = trangThai,
       _builderLoading = builderLoading,
       _builderError = builderError,
       _builderData = builderData;

  @override
  Widget build(BuildContext context) {
    switch (_trangThai) {
      case TrangThai.loading:
        return _builderLoading ?? const CircularProgressIndicator();
      case TrangThai.data:
        if (_builderData == null) {
          return const Text('Khong co du lieu');
        }
        return _builderData;
      case TrangThai.error:
        return _builderError ?? const Text('Loi xu li du lieu');
    }
  }
}

/// Cac trang thai cho AsyncView.
enum TrangThai { loading, data, error }
