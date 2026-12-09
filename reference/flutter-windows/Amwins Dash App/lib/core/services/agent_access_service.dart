import 'dart:async';
import '../../data/data_sources/remote/agent_search_remote_data_source.dart';
import '../../data/models/agent_access_webapp_response_modal.dart';
import 'server_state_service.dart';

/// Service to manage agent access data in memory
/// Replaces SharedPreferences storage for jsonOSISAgentData
class AgentAccessService {
  final AgentSearchRemoteDataSource _remoteDataSource;
  final ServerStateService _serverStateService;

  // In-memory cache
  Map<String, dynamic>? _cachedAgentData;
  String? _cachedAgentNumber;
  String? _cachedServerState;
  DateTime? _lastFetchTime;

  // Stream controller for notifying listeners of data changes
  final _dataController = StreamController<Map<String, dynamic>?>.broadcast();
  
  /// Stream that emits whenever agent data is updated
  Stream<Map<String, dynamic>?> get dataStream => _dataController.stream;

  AgentAccessService(
    this._remoteDataSource,
    this._serverStateService,
  );

  /// Get current agent access data from cache
  /// Returns null if no data is cached
  Map<String, dynamic>? getAgentAccessData() {
    // Check if server state changed - if so, clear cache
    final currentServerState = _serverStateService.getCurrentState();
    if (_cachedServerState != null && _cachedServerState != currentServerState) {
      print('AgentAccessService: Server state changed. Clearing cache.');
      clearCache();
      _cachedServerState = currentServerState;
    }
    
    return _cachedAgentData;
  }

  /// Get cached agent number
  String? get cachedAgentNumber => _cachedAgentNumber;

  /// Check if data is cached for a specific agent
  bool hasCachedDataForAgent(String agentNumber) {
    return _cachedAgentData != null && _cachedAgentNumber == agentNumber;
  }

  /// Fetch agent access data from API and cache it in memory
  /// Returns the fetched data
  Future<Map<String, dynamic>?> fetchAndCacheAgentData({
    required String agentNumber,
    bool forceRefresh = false,
  }) async {
    try {
      // Check if we already have cached data for this agent
      if (!forceRefresh && hasCachedDataForAgent(agentNumber)) {
        print('AgentAccessService: Using cached data for agent $agentNumber');
        return _cachedAgentData;
      }

      // Get current server state
      final currentServerState = _serverStateService.getCurrentState();
      
      // If server state changed, clear cache
      if (_cachedServerState != null && _cachedServerState != currentServerState) {
        print('AgentAccessService: Server state changed. Clearing cache and fetching fresh data.');
        clearCache();
      }

      print('AgentAccessService: Fetching agent data for agent $agentNumber');
      
      // Call API to fetch agent access data
      final response = await _remoteDataSource.fetchAgentAccessData(
        agentNumber: agentNumber,
      );

      // Cache the raw data
      _cachedAgentData = response.rawData;
      _cachedAgentNumber = agentNumber;
      _cachedServerState = currentServerState;
      _lastFetchTime = DateTime.now();

      print('AgentAccessService: Agent data cached successfully');
      print('AgentAccessService: Data size: ${response.rawData.toString().length} characters');

      // Notify listeners
      _dataController.add(_cachedAgentData);

      return _cachedAgentData;
    } catch (e) {
      print('AgentAccessService: Error fetching agent data: $e');
      return null;
    }
  }

  /// Refresh agent data by calling API (always fetches fresh data)
  Future<Map<String, dynamic>?> refreshAgentData({
    required String agentNumber,
  }) async {
    return await fetchAndCacheAgentData(
      agentNumber: agentNumber,
      forceRefresh: true,
    );
  }

  /// Clear the cache
  void clearCache() {
    print('AgentAccessService: Clearing cache');
    _cachedAgentData = null;
    _cachedAgentNumber = null;
    _cachedServerState = null;
    _lastFetchTime = null;
    _dataController.add(null);
  }

  /// Get last fetch time
  DateTime? get lastFetchTime => _lastFetchTime;

  /// Dispose resources
  void dispose() {
    _dataController.close();
  }
}
