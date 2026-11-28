import 'package:flutter/material.dart';

/// Màn hình tuỳ chọn món (bản tạm).
class ItemOptionsScreen extends StatelessWidget {
  const ItemOptionsScreen({super.key, this.tenMon = ''});

  final String tenMon;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tenMon.isNotEmpty ? tenMon : 'Tuỳ chọn món')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (tenMon.isNotEmpty) ...[
                Text(
                  tenMon,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
              ],
              const Text('Chức năng tuỳ chọn đang phát triển'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Đóng'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
