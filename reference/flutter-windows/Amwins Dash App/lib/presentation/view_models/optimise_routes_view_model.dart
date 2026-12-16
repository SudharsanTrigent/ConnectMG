import 'dart:convert';
import 'package:intl/intl.dart';
import '../../core/services/google_maps_directions_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/user_data_service.dart';
import '../../core/services/location_service.dart';
import '../../domain/usecases/create_call_plan_usecase.dart';
import '../../domain/usecases/get_call_plan_usecase.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../data/models/agent_map_modal.dart';
import 'base_view_model.dart';

class OptimiseRoutesViewModel extends BaseViewModel {
  static const String resultsStorageKey = 'call_plan_build_results';
  static const String startDateStorageKey = 'call_plan_selected_start_date';
  static const String assignedAgentsByDateStorageKey = 'optimise_routes_assigned_agents_by_date';

  final StorageService _storageService;
  final UserDataService _userDataService;
  final LocationService _locationService;
  final CreateCallPlanUseCase _createCallPlanUseCase;
  final GetCallPlanUseCase _getCallPlanUseCase;
  final AuthRepository _authRepository;

  OptimiseRoutesViewModel(
    this._storageService,
    this._userDataService,
    this._locationService,
    this._createCallPlanUseCase,
    this._getCallPlanUseCase,
    this._authRepository,
  );

  DateTime _weekStart = _mondayFor(DateTime.now());
  int _selectedDayIndex = 0;
  bool _isCreatingCallPlan = false;
  final Map<String, List<AgentMapModel>> _assignedAgentsByDate = {};
  final Map<String, Map<String, dynamic>?> _routeDataByDate = {}; // Store route polyline and data
  final Map<String, List<AgentMapModel>> _optimizedAgentsByDate = {};
  double? _userLatitude;
  double? _userLongitude;

  set weekStart(DateTime value) {
    _weekStart = value;
    notifyListeners();
  }

  int get selectedDayIndex => _selectedDayIndex;
  DateTime get weekStart => _weekStart;
  bool get isCreatingCallPlan => _isCreatingCallPlan;

  List<DateTime> get weekDays =>
      List.generate(5, (index) => _weekStart.add(Duration(days: index)));

  String get dateRangeLabel {
    final formatter = DateFormat('MMM d');
    final endDate = _weekStart.add(const Duration(days: 4));
    return '${formatter.format(_weekStart)} - ${formatter.format(endDate)}';
  }

  Future<void> loadData({String? apiKey}) async {
    setLoading(true);
    await _loadUserLocation();
    
    // Only load weekStart from storage if it hasn't been explicitly set
    // This prevents overriding the weekStart that was set from table view
    final storedWeekStart = await _getStoredWeekStart();
    if (storedWeekStart != null) {
      // Only use stored value if current weekStart is the default (today's Monday)
      final currentMonday = _mondayFor(DateTime.now());
      if (_weekStart.year == currentMonday.year &&
          _weekStart.month == currentMonday.month &&
          _weekStart.day == currentMonday.day) {
        // Current weekStart is default, use stored value
        _weekStart = storedWeekStart;
        print('📦 OptimiseRoutes: Loaded weekStart from storage: $_weekStart');
      } else {
        // WeekStart was explicitly set, keep it and update storage
        await _storageService.saveString(
          startDateStorageKey,
          _weekStart.toIso8601String(),
        );
        print('📦 OptimiseRoutes: Using explicitly set weekStart: $_weekStart');
      }
    } else {
      // No stored value, keep current weekStart (might be default or explicitly set)
      print('📦 OptimiseRoutes: No stored weekStart, using current: $_weekStart');
    }
    
    // Load assigned agents from storage (set by tableview screen)
    await _loadAssignedAgentsFromStorage();
    
    print('📦 OptimiseRoutes: After loadData - ${_assignedAgentsByDate.length} days with agents');
    print('📦 OptimiseRoutes: WeekStart: $_weekStart');
    
    // Only optimize if we have agents assigned
    if (_assignedAgentsByDate.isNotEmpty && apiKey != null && apiKey.isNotEmpty) {
      await _optimizeAllDays(apiKey: apiKey);
    }
    setLoading(false);
  }

  /// Get stored weekStart without setting it
  Future<DateTime?> _getStoredWeekStart() async {
    final stored = _storageService.getString(startDateStorageKey);
    if (stored == null || stored.isEmpty) {
      return null;
    }
    try {
      final date = DateTime.parse(stored);
      return _mondayFor(date);
    } catch (e) {
      return null;
    }
  }

  Future<void> _loadUserLocation() async {
    final saved = await _locationService.getSavedLocation();
    if (saved != null) {
      _userLatitude = saved.latitude;
      _userLongitude = saved.longitude;
      return;
    }
    final lastKnown = await _locationService.getLastKnownPosition();
    if (lastKnown != null) {
      _userLatitude = lastKnown.latitude;
      _userLongitude = lastKnown.longitude;
    }
  }

  void selectDay(int index, {String? apiKey}) {
    if (_selectedDayIndex == index) return;
    _selectedDayIndex = index;
    notifyListeners();
    // Optimize route for selected day if not already optimized
    if (apiKey != null && apiKey.isNotEmpty) {
      final dateKey = _dateKeyForIndex(index);
      if (_routeDataByDate[dateKey] == null) {
        optimizeDay(index, apiKey: apiKey);
      }
    }
  }

  void goPrevWeek({String? apiKey}) {
    _weekStart = _weekStart.subtract(const Duration(days: 7));
    _selectedDayIndex = 0;
    _assignedAgentsByDate.clear();
    _routeDataByDate.clear();
    _optimizedAgentsByDate.clear();
    notifyListeners();
    if (apiKey != null && apiKey.isNotEmpty) {
      _optimizeAllDays(apiKey: apiKey);
    }
  }

  void goNextWeek({String? apiKey}) {
    _weekStart = _weekStart.add(const Duration(days: 7));
    _selectedDayIndex = 0;
    _assignedAgentsByDate.clear();
    _routeDataByDate.clear();
    _optimizedAgentsByDate.clear();
    notifyListeners();
    if (apiKey != null && apiKey.isNotEmpty) {
      _optimizeAllDays(apiKey: apiKey);
    }
  }

  String _dateKeyForIndex(int index) {
    final date = _weekStart.add(Duration(days: index));
    return DateFormat('yyyy-MM-dd').format(date);
  }

  List<AgentMapModel> getAgentsForDay(int dayIndex) {
    final dateKey = _dateKeyForIndex(dayIndex);
    return _assignedAgentsByDate[dateKey] ?? [];
  }

  Map<String, dynamic>? getRouteDataForDay(int dayIndex) {
    final dateKey = _dateKeyForIndex(dayIndex);
    return _routeDataByDate[dateKey];
  }

  List<AgentMapModel> getOptimizedAgentsForDay(int dayIndex) {
    final dateKey = _dateKeyForIndex(dayIndex);
    return _optimizedAgentsByDate[dateKey] ?? [];
  }

  double? get userLatitude => _userLatitude;
  double? get userLongitude => _userLongitude;

  bool get hasAnyAgents {
    return _assignedAgentsByDate.values.any((list) => list.isNotEmpty);
  }

  Future<void> _loadAgentsFromStorage() async {
    final raw = _storageService.getString(resultsStorageKey);
    if (raw == null || raw.isEmpty) {
      return;
    }
    try {
      final json = jsonDecode(raw) as Map<String, dynamic>;
      final agentList = (json['agents'] as List<dynamic>? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(AgentMapModel.fromJson)
          .toList();

      // Group agents by date (for now, we'll use the selected day from table view)
      // In a real scenario, you'd load the assigned agents by date from storage
      // For now, we'll assume agents are assigned to days in the table view
      // and we need to load that assignment
      _loadAssignedAgentsFromTableViewModel();
    } catch (e) {
      print('Error loading agents: $e');
    }
  }

  void _loadAssignedAgentsFromTableViewModel() {
    // This should load the agents that were assigned to each day in the table view
    // For now, we'll check if there's stored assignment data
    // In a real implementation, you'd store the day assignments when agents are added
    // For this implementation, we'll optimize based on all agents for each day
    // The actual assignment should come from the table view screen's state
  }

  Future<void> _loadWeekStartFromStorage() async {
    final stored = _storageService.getString(startDateStorageKey);
    if (stored == null || stored.isEmpty) {
      _weekStart = _mondayFor(DateTime.now());
      print('📦 OptimiseRoutes: No stored weekStart, using current week: $_weekStart');
      return;
    }
    try {
      final date = DateTime.parse(stored);
      final loadedWeekStart = _mondayFor(date);
      _weekStart = loadedWeekStart;
      print('📦 OptimiseRoutes: Loaded weekStart from storage: $_weekStart');
    } catch (e) {
      _weekStart = _mondayFor(DateTime.now());
      print('📦 OptimiseRoutes: Error parsing stored weekStart, using current week: $_weekStart');
    }
  }

  /// Set assigned agents for a specific day (called from table view screen)
  void setAssignedAgentsForDay(int dayIndex, List<AgentMapModel> agents) {
    final dateKey = _dateKeyForIndex(dayIndex);
    _assignedAgentsByDate[dateKey] = List.from(agents);
    notifyListeners();
  }

  /// Set all assigned agents by date (called from table view screen)
  Future<void> setAssignedAgentsByDate(
    Map<String, List<AgentMapModel>> agentsByDate, {
    String? apiKey,
  }) async {
    print('📦 OptimiseRoutes: Setting assigned agents by date - ${agentsByDate.length} days');
    print('📦 OptimiseRoutes: Current weekStart before setting: $_weekStart');
    for (var entry in agentsByDate.entries) {
      print('  Day ${entry.key}: ${entry.value.length} agents');
    }
    
    _assignedAgentsByDate.clear();
    _assignedAgentsByDate.addAll(agentsByDate);
    
    // Store weekStart in storage - this is critical to preserve the correct week
    await _storageService.saveString(
      startDateStorageKey,
      _weekStart.toIso8601String(),
    );
    print('📦 OptimiseRoutes: Saved weekStart to storage: $_weekStart');
    
    // Store agents in storage so they persist after navigation
    await _saveAssignedAgentsToStorage(agentsByDate);
    
    notifyListeners();
    setLoading(true);
    await _loadUserLocation();
    await _optimizeAllDays(apiKey: apiKey);
    setLoading(false);
  }

  /// Save assigned agents to storage
  Future<void> _saveAssignedAgentsToStorage(
    Map<String, List<AgentMapModel>> agentsByDate,
  ) async {
    try {
      final agentsMap = <String, dynamic>{};
      for (var entry in agentsByDate.entries) {
        agentsMap[entry.key] = entry.value.map((a) => a.toJson()).toList();
      }
      await _storageService.saveString(
        assignedAgentsByDateStorageKey,
        jsonEncode(agentsMap),
      );
      print('✅ OptimiseRoutes: Saved ${agentsByDate.length} days to storage');
    } catch (e) {
      print('❌ Error saving assigned agents: $e');
    }
  }

  /// Load assigned agents from storage
  Future<void> _loadAssignedAgentsFromStorage() async {
    try {
      final raw = _storageService.getString(assignedAgentsByDateStorageKey);
      if (raw == null || raw.isEmpty) {
        print('📦 OptimiseRoutes: No assigned agents found in storage');
        return;
      }
      
      final agentsMap = jsonDecode(raw) as Map<String, dynamic>;
      _assignedAgentsByDate.clear();
      
      print('📦 OptimiseRoutes: Loading assigned agents from storage - ${agentsMap.length} days');
      for (var entry in agentsMap.entries) {
        final agentsList = (entry.value as List<dynamic>)
            .map((a) => AgentMapModel.fromJson(a as Map<String, dynamic>))
            .toList();
        _assignedAgentsByDate[entry.key] = agentsList;
        print('  Day ${entry.key}: ${agentsList.length} agents loaded');
      }
    } catch (e) {
      print('❌ Error loading assigned agents: $e');
    }
  }

  /// Optimize routes for all days that have agents
  Future<void> _optimizeAllDays({String? apiKey}) async {
    _routeDataByDate.clear();
    _optimizedAgentsByDate.clear();

    if (apiKey == null || apiKey.isEmpty) {
      print('⚠️ Google Maps API key not provided');
      return;
    }

    for (var i = 0; i < 5; i++) {
      final dateKey = _dateKeyForIndex(i);
      final agents = _assignedAgentsByDate[dateKey] ?? [];
      
      if (agents.isEmpty) continue;

      try {
        final result = await GoogleMapsDirectionsService.getOptimizedRoute(
          apiKey: apiKey,
          agents: agents,
          originLat: _userLatitude,
          originLng: _userLongitude,
        );
        
        _routeDataByDate[dateKey] = result;
        
        // Apply optimized waypoint order if available
        List<AgentMapModel> optimizedAgents = List.from(agents);
        if (result['waypointOrder'] != null) {
          final waypointOrder = result['waypointOrder'] as List<int>;
          if (waypointOrder.isNotEmpty && waypointOrder.length == agents.length) {
            optimizedAgents = waypointOrder.map((idx) => agents[idx]).toList();
          }
        }
        
        _optimizedAgentsByDate[dateKey] = optimizedAgents;
        notifyListeners();
      } catch (e) {
        print('Error optimizing route for day $i: $e');
        setError('Failed to optimize route for ${DateFormat('EEE').format(_weekStart.add(Duration(days: i)))}: $e');
      }
    }
  }

  /// Optimize route for a specific day
  Future<void> optimizeDay(int dayIndex, {required String apiKey}) async {
    final dateKey = _dateKeyForIndex(dayIndex);
    final agents = _assignedAgentsByDate[dateKey] ?? [];
    
    if (agents.isEmpty) {
      _routeDataByDate[dateKey] = null;
      _optimizedAgentsByDate[dateKey] = [];
      notifyListeners();
      return;
    }

    setLoading(true);
    clearError();

    try {
      final result = await GoogleMapsDirectionsService.getOptimizedRoute(
        apiKey: apiKey,
        agents: agents,
        originLat: _userLatitude,
        originLng: _userLongitude,
      );
      
      _routeDataByDate[dateKey] = result;
      
      // Apply optimized waypoint order if available
      List<AgentMapModel> optimizedAgents = List.from(agents);
      if (result['waypointOrder'] != null) {
        final waypointOrder = result['waypointOrder'] as List<int>;
        if (waypointOrder.isNotEmpty && waypointOrder.length == agents.length) {
          optimizedAgents = waypointOrder.map((idx) => agents[idx]).toList();
        }
      }
      
      _optimizedAgentsByDate[dateKey] = optimizedAgents;
      notifyListeners();
    } catch (e) {
      print('Error optimizing route: $e');
      setError('Failed to optimize route: $e');
    } finally {
      setLoading(false);
    }
  }

  Future<bool> _hasExistingCallPlanForWeek(String username) async {
    final formatter = DateFormat('yyyyMMdd');
    final startDate = formatter.format(_weekStart);
    final endDate = formatter.format(_weekStart.add(const Duration(days: 4)));

    print('🔍 OptimiseRoutes: Checking for existing call plan');
    print('   Week Start: $_weekStart');
    print('   Start Date: $startDate');
    print('   End Date: $endDate');

    final result = await _getCallPlanUseCase.call(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: 'N',
    );

    if (result.runtimeType.toString().contains('Right')) {
      final entity = (result as dynamic).value;
      final rawData = entity.rawData as Map<String, dynamic>;
      final hasExisting = rawData.values.any(
        (value) => value is List && value.isNotEmpty,
      );
      print('   Has existing call plan: $hasExisting');
      if (hasExisting) {
        print('   Existing call plan dates: ${rawData.keys.toList()}');
      }
      return hasExisting;
    }

    print('   No call plan found or error occurred');
    return false;
  }

  Future<bool> createCallPlan() async {
    if (_isCreatingCallPlan) return false;
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) {
      setError('Username is missing');
      return false;
    }

    print('📝 OptimiseRoutes: Creating call plan');
    print('   Current weekStart: $_weekStart');
    print('   Week range: ${dateRangeLabel}');

    // Check if call plan already exists for this week
    final hasExisting = await _hasExistingCallPlanForWeek(username);
    if (hasExisting) {
      setError('Call plan already exists for this week');
      return false;
    }

    final callPlanPayload = _buildCallPlanPayload();
    if (callPlanPayload.isEmpty) {
      setError('Please add at least one agent');
      return false;
    }
    print('OptimiseRoutes: createCallPlan payload: '
        '${jsonEncode(callPlanPayload)}');
    
    // Verify the payload dates match the weekStart
    if (callPlanPayload.isNotEmpty) {
      final firstCheckinDate = callPlanPayload.first['checkin_date'] as int;
      final formatter = DateFormat('yyyyMMdd');
      final expectedFirstDate = int.parse(formatter.format(_weekStart));
      print('   First checkin date in payload: $firstCheckinDate');
      print('   Expected first date (from weekStart): $expectedFirstDate');
      if (firstCheckinDate != expectedFirstDate) {
        print('   ⚠️ WARNING: Payload date mismatch! Payload: $firstCheckinDate, Expected: $expectedFirstDate');
      }
    }

    clearError();
    _isCreatingCallPlan = true;
    notifyListeners();

    final result = await _createCallPlanUseCase.call(
      username: username,
      callPlan: jsonEncode(callPlanPayload),
    );

    _isCreatingCallPlan = false;
    notifyListeners();

    if (result.runtimeType.toString().contains('Right')) {
      try {
        await _authRepository.saveRepCallPlanAsObject();
      } catch (error) {
        print('OptimiseRoutes: Error saving rep call plan: $error');
      }
      // Clear stored agents and route data after successful creation
      await _clearStoredData();
      return true;
    }

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
    }

    return false;
  }

  List<Map<String, dynamic>> _buildCallPlanPayload() {
    final formatter = DateFormat('yyyyMMdd');
    final payload = <Map<String, dynamic>>[];

    // Use optimized agents if available, otherwise use assigned agents
    for (var i = 0; i < 5; i++) {
      final dateKey = _dateKeyForIndex(i);
      final optimizedAgents = _optimizedAgentsByDate[dateKey];
      final agentsForDay = optimizedAgents ?? _assignedAgentsByDate[dateKey] ?? [];
      
      if (agentsForDay.isEmpty) continue;

      final checkinDate =
          int.parse(formatter.format(_weekStart.add(Duration(days: i))));
      final visits = agentsForDay
          .map(_visitPayloadForAgent)
          .whereType<Map<String, dynamic>>()
          .toList();

      if (visits.isEmpty) continue;

      payload.add({
        'checkin_date': checkinDate,
        'visits': visits,
      });
    }

    return payload;
  }

  Map<String, dynamic>? _visitPayloadForAgent(AgentMapModel agent) {
    final visitId = agent.visitId;
    if (visitId != null && visitId.isNotEmpty) {
      return {'id': visitId};
    }
    if (agent.agentNumber.isEmpty) return null;
    return {'number': agent.agentNumber};
  }

  Future<void> clearStoredResults() async {
    await _storageService.remove(resultsStorageKey);
  }

  /// Clear all stored data (agents, routes, build results) after successful call plan creation.
  /// Also clears call_plan_build_results so the edit module list/map stay empty until Refine Search.
  Future<void> _clearStoredData() async {
    _assignedAgentsByDate.clear();
    _routeDataByDate.clear();
    _optimizedAgentsByDate.clear();
    await _storageService.remove(assignedAgentsByDateStorageKey);
    await _storageService.remove(resultsStorageKey);
    notifyListeners();
    print('✅ OptimiseRoutes: Cleared all stored data after successful call plan creation');
  }

  static DateTime _mondayFor(DateTime date) {
    return DateTime(date.year, date.month, date.day)
        .subtract(Duration(days: date.weekday - DateTime.monday));
  }
}
