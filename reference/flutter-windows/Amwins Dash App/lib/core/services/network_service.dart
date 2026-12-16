import 'package:http/http.dart' as http;
import 'dart:convert';
import '../errors/exceptions.dart';

/// Network service for HTTP requests
class NetworkService {
  final http.Client _client;

  NetworkService({http.Client? client}) : _client = client ?? http.Client();

  /// GET request
  Future<Map<String, dynamic>> get(
    String url, {
    Map<String, String>? headers,
  }) async {
    try {
      print('🌐 GET Request: $url');
      print('📋 Headers: $headers');

      final response = await _client.get(Uri.parse(url), headers: headers);

      print('✅ Response Status: ${response.statusCode}');
      // print('📦 Response Body: ${response.body}');

      return _handleResponse(response);
    } catch (e) {
      print('❌ GET Request Failed: $e');
      throw NetworkException('Failed to perform GET request: $e');
    }
  }

  /// POST request
  Future<Map<String, dynamic>> post(
    String url, {
    Map<String, String>? headers,
    Map<String, dynamic>? body,
  }) async {
    try {
      print('🌐 POST Request: $url');
      print('📋 Headers: $headers');
      print('📤 Body: $body');

      final response = await _client.post(
        Uri.parse(url),
        headers: headers,
        body: body != null ? jsonEncode(body) : null,
      );

      print('✅ Response Status: ${response.statusCode}');
      // print('📦 Response Body: ${response.body}');

      return _handleResponse(response);
    } catch (e) {
      print('❌ POST Request Failed: $e');
      throw NetworkException('Failed to perform POST request: $e');
    }
  }

  /// POST Form request (x-www-form-urlencoded)
  Future<Map<String, dynamic>> postForm(
    String url, {
    Map<String, String>? headers,
    Map<String, dynamic>? body,
  }) async {
    try {
      print('🌐 POST Form Request: $url');
      print('📋 Headers: $headers');
      print('📤 Body: $body');

      // Convert Map<String, dynamic> to Map<String, String> for form encoding
      final Map<String, String>? formBody = body?.map(
        (key, value) => MapEntry(key, value.toString()),
      );

      print('📤 Form Encoded Body: $formBody');

      final response = await _client.post(
        Uri.parse(url),
        headers: headers,
        body:
            formBody, // HTTP client will automatically encode as x-www-form-urlencoded
      );

      print('✅ Response Status: ${response.statusCode}');
      // print('📦 Response Body: ${response.body}');

      return _handleResponse(response);
    } catch (e) {
      print('❌ POST Form Request Failed: $e');
      throw NetworkException('Failed to perform POST Form request: $e');
    }
  }

  /// Handle HTTP response
  Map<String, dynamic> _handleResponse(http.Response response) {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final decoded = jsonDecode(response.body);
      // Handle case where API returns a List (e.g., empty array [])
      if (decoded is List) {
        // Convert empty list to empty map, or wrap list in a map
        if (decoded.isEmpty) {
          return <String, dynamic>{};
        } else {
          // If list has items, wrap it in a map (unlikely but handle it)
          return <String, dynamic>{'data': decoded};
        }
      }
      // If it's already a Map, return it
      if (decoded is Map<String, dynamic>) {
        return decoded;
      }
      // Fallback: try to cast (will throw if it fails, which is expected)
      return decoded as Map<String, dynamic>;
    } else if (response.statusCode >= 400 && response.statusCode < 500) {
      // Try to parse error message from response body
      String errorMessage = 'Client error: ${response.statusCode}';
      try {
        final errorBody = jsonDecode(response.body) as Map<String, dynamic>;
        if (errorBody.containsKey('message')) {
          errorMessage = errorBody['message'] as String;
        }
      } catch (e) {
        // If parsing fails, use default error message
      }

      throw ServerException(errorMessage, code: response.statusCode.toString());
    } else {
      throw ServerException(
        'Server error: ${response.statusCode}',
        code: response.statusCode.toString(),
      );
    }
  }

  void dispose() {
    _client.close();
  }
}
