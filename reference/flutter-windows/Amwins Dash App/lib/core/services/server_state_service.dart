import '../errors/exceptions.dart';
import 'storage_service.dart';

/// Service to manage server state (TX/FL)
class ServerStateService {
  final StorageService _storageService;
  
  static const String _serverStateKey = 'server_state';
  static const String defaultState = 'TX'; // Default to Texas

  ServerStateService(this._storageService);

  /// Get current server state (TX or FL), defaults to TX
  String getCurrentState() {
    try {
      return _storageService.getString(_serverStateKey) ?? defaultState;
    } catch (e) {
      throw CacheException('Failed to get server state: $e');
    }
  }

  /// Set server state (TX or FL)
  Future<void> setServerState(String state) async {
    try {
      if (state != 'TX' && state != 'FL') {
        throw ArgumentError('Server state must be either "TX" or "FL"');
      }
      await _storageService.saveString(_serverStateKey, state);
    } catch (e) {
      throw CacheException('Failed to save server state: $e');
    }
  }

  /// Check if current state is Texas
  bool isTexas() {
    return getCurrentState() == 'TX';
  }

  /// Check if current state is Florida
  bool isFlorida() {
    return getCurrentState() == 'FL';
  }
}
