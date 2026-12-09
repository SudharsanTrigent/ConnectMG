import 'package:flutter/foundation.dart';

/// App logger utility
class AppLogger {
  AppLogger._();

  /// Log debug message
  static void debug(String message, [dynamic data]) {
    if (kDebugMode) {
      print('🐛 DEBUG: $message ${data != null ? '- $data' : ''}');
    }
  }

  /// Log info message
  static void info(String message, [dynamic data]) {
    if (kDebugMode) {
      print('ℹ️ INFO: $message ${data != null ? '- $data' : ''}');
    }
  }

  /// Log warning message
  static void warning(String message, [dynamic data]) {
    if (kDebugMode) {
      print('⚠️ WARNING: $message ${data != null ? '- $data' : ''}');
    }
  }

  /// Log error message
  static void error(String message, [dynamic error, StackTrace? stackTrace]) {
    if (kDebugMode) {
      print('❌ ERROR: $message');
      if (error != null) print('Error: $error');
      if (stackTrace != null) print('StackTrace: $stackTrace');
    }
  }
}
