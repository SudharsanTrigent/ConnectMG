import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:intl/intl.dart';

import '../../core/services/location_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/user_data_service.dart';
import '../../domain/usecases/get_call_plan_usecase.dart';
import '../../domain/usecases/create_call_plan_usecase.dart';
import '../../domain/usecases/update_call_plan_visits_usecase.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../data/models/agent_map_modal.dart';
import 'base_view_model.dart';

class CallPlanTableViewModel extends BaseViewModel {
  static const String resultsStorageKey = 'call_plan_build_results';
  static const String startDateStorageKey = 'call_plan_selected_start_date';
  static const String endDateStorageKey = 'call_plan_selected_end_date';
  static const String searchLatStorageKey = 'call_plan_search_latitude';
  static const String searchLngStorageKey = 'call_plan_search_longitude';
  static const String searchNameStorageKey = 'call_plan_search_name';
  static const String originStorageKey = 'call_plan_tableview_origin';
  static const String flowModeStorageKey = 'call_plan_flow_mode';
  static const String selectedDayStorageKey = 'call_plan_table_selected_day';

  final StorageService _storageService;
  final LocationService _locationService;
  final UserDataService _userDataService;
  final GetCallPlanUseCase _getCallPlanUseCase;
  final UpdateCallPlanVisitsUseCase _updateCallPlanVisitsUseCase;
  final CreateCallPlanUseCase _createCallPlanUseCase;
  final AuthRepository _authRepository;

  CallPlanTableViewModel(
    this._storageService,
    this._locationService,
    this._userDataService,
    this._getCallPlanUseCase,
    this._updateCallPlanVisitsUseCase,
    this._createCallPlanUseCase,
    this._authRepository,
  );

  List<AgentMapModel> _agents = [];
  int _selectedSegment = 0;
  int _selectedDayIndex = 0;
  DateTime _weekStart = _mondayFor(DateTime.now());
  double? _userLatitude;
  double? _userLongitude;
  double? _searchLatitude;
  double? _searchLongitude;
  String? _searchName;
  bool _isCreatingCallPlan = false;
  String _agentSearchQuery = '';

  final Map<String, List<AgentMapModel>> _assignedAgentsByDate = {};
  bool _isRemovingAgent = false;

  /// The raw list of agents returned by the API.
  List<AgentMapModel> get agents => _agents;

  /// The client-side search query (agent name or number).
  String get agentSearchQuery => _agentSearchQuery;

  /// Agents filtered client-side by [agentSearchQuery].
  /// Returns all agents when the query is empty.
  List<AgentMapModel> get filteredAgents {
    if (_agentSearchQuery.isEmpty) return _agents;
    final query = _agentSearchQuery.toLowerCase();
    return _agents.where((agent) {
      final nameMatch = agent.agentName1.toLowerCase().contains(query);
      final numberMatch = agent.agentNumber.toLowerCase().contains(query);
      return nameMatch || numberMatch;
    }).toList();
  }

  /// Update the client-side search query and notify listeners.
  void setAgentSearchQuery(String query) {
    _agentSearchQuery = query.trim();
    notifyListeners();
  }

  /// True while the remove (update visit) API is in progress in edit mode.
  bool get isRemovingAgent => _isRemovingAgent;
  
  /// Get agents filtered for map view - excludes agents already in scheduled days
  /// NOTE: This is kept for backward compatibility but should not be used for map filtering
  /// Use getAllAgentsForMap() and updateMarkerVisibility() instead
  List<AgentMapModel> get agentsForMapView {
    // Get all agent numbers that are already scheduled
    final scheduledAgentNumbers = _assignedAgentsByDate.values
        .expand((list) => list)
        .map((agent) => agent.agentNumber)
        .toSet();
    
    // Filter out scheduled agents from the map view
    return _agents.where((agent) => 
        !scheduledAgentNumbers.contains(agent.agentNumber)
    ).toList();
  }

  /// Get all agents for map initialization (all agents should be loaded initially)
  List<AgentMapModel> get allAgentsForMap => _agents;

  /// Get list of agent numbers that should be visible on the map
  /// (excludes agents that are scheduled)
  List<String> get visibleAgentNumbers {
    final scheduled = _scheduledAgentNumbersSet;
    return _agents
        .where((agent) => !scheduled.contains(agent.agentNumber))
        .map((agent) => agent.agentNumber)
        .toList();
  }

  /// Agent numbers that are in the scheduler (any day). Used to show green on map.
  List<String> get scheduledAgentNumbers {
    return _assignedAgentsByDate.values
        .expand((list) => list)
        .map((agent) => agent.agentNumber)
        .toSet()
        .toList();
  }

  Set<String> get _scheduledAgentNumbersSet =>
      _assignedAgentsByDate.values
          .expand((list) => list)
          .map((agent) => agent.agentNumber)
          .toSet();

  /// True when [agentNumber] has already been added to the scheduler (any day).
  /// Used by the list view to show the agent as green and hide the add button,
  /// matching the map view behavior.
  bool isAgentScheduled(String agentNumber) =>
      _scheduledAgentNumbersSet.contains(agentNumber);
  
  int get selectedSegment => _selectedSegment;
  int get selectedDayIndex => _selectedDayIndex;
  DateTime get weekStart => _weekStart;
  double? get userLatitude => _userLatitude;
  double? get userLongitude => _userLongitude;
  double? get mapLatitude => _searchLatitude ?? _userLatitude;
  double? get mapLongitude => _searchLongitude ?? _userLongitude;
  String? get mapLocationName => _searchName;
  bool get isCreatingCallPlan => _isCreatingCallPlan;
  bool get isEditMode => _isEditMode();

  List<DateTime> get weekDays =>
      List.generate(5, (index) => _weekStart.add(Duration(days: index)));

  String get dateRangeLabel {
    final formatter = DateFormat('MMM d');
    final endDate = _weekStart.add(const Duration(days: 4));
    return '${formatter.format(_weekStart)} - ${formatter.format(endDate)}';
  }

  Future<void> loadData() async {
    setLoading(true);
    if (_isEditMode()) {
      // In edit mode, check if there are stored results
      // If results exist, they might be from refine search - load them
      // If no results exist, clear old data (first time entering edit mode)
      final origin = getOrigin();
      final hasStoredResults = _hasStoredResults();
      
      if (hasStoredResults) {
        // Results exist - load them (could be from refine search or previous create flow)
        // In edit mode, we want to show refine search results if user just did a search
        await _loadAgentsFromStorage();
        print(' CallPlanTableView: Loaded stored results in edit mode (origin: $origin)');
      } else {
        // No stored results - first time entering edit mode, clear old data
        // The agents will be loaded from existing call plan via _loadEditCallPlanIfNeeded
        await _clearAgents();
        if (origin != 'build') {
          // Only clear search location if not coming from refine search
          await clearStoredSearchLocation();
        }
        print(' CallPlanTableView: Cleared old data in edit mode (no stored results)');
      }
    } else {
      await _loadAgentsFromStorage();
    }
    await _loadWeekStartFromStorage();
    await _restoreTableSelectedDayFromStorage();
    await _loadUserLocation();
    _loadSearchLocation();
    if (!_isEditMode()) {
      await _loadSchedulerFromStorage();
    }
    await _loadEditCallPlanIfNeeded();
    if (_isEditMode()) {
      await _loadSchedulerFromStorage();
    }
    setLoading(false);
  }

  Future<void> clearStoredResults() async {
    await _storageService.remove(resultsStorageKey);
  }

  /// Clear persisted scheduler data for current user (date+username).
  /// Call when user goes to call plan screen or taps Optimize Routes.
  Future<void> clearSchedulerStorage() async {
    final username = _userDataService.getLoginUsername();
    await _storageService.clearCallPlanSchedulerData(username);
  }

  Future<void> clearStoredSearchLocation() async {
    await _storageService.remove(searchLatStorageKey);
    await _storageService.remove(searchLngStorageKey);
    await _storageService.remove(searchNameStorageKey);
  }

  Future<void> clearStoredDateRange() async {
    await _storageService.remove(startDateStorageKey);
  }

  String? getOrigin() {
    return _storageService.getString(originStorageKey);
  }

  Future<void> setOrigin(String origin) async {
    await _storageService.saveString(originStorageKey, origin);
  }

  Future<void> clearOrigin() async {
    await _storageService.remove(originStorageKey);
  }

  void setSegment(int index) {
    if (_selectedSegment == index) return;
    _selectedSegment = index;
    notifyListeners();
  }

  void selectDay(int index) {
    if (_selectedDayIndex == index) return;
    _selectedDayIndex = index;
    notifyListeners();
    unawaited(persistTableSelectedDay());
  }

  void goPrevWeek() {
    _persistSchedulerToStorage();
    _weekStart = _weekStart.subtract(const Duration(days: 7));
    _selectedDayIndex = 0;
    unawaited(persistTableSelectedDay());
    _assignedAgentsByDate.clear();
    notifyListeners();
    if (!_isEditMode()) {
      _loadSchedulerFromStorage().then((_) => notifyListeners());
    } else {
      _loadEditCallPlanIfNeeded().then((_) => _loadSchedulerFromStorage()).then((_) => notifyListeners());
    }
  }

  void goNextWeek() {
    _persistSchedulerToStorage();
    _weekStart = _weekStart.add(const Duration(days: 7));
    _selectedDayIndex = 0;
    unawaited(persistTableSelectedDay());
    _assignedAgentsByDate.clear();
    notifyListeners();
    if (!_isEditMode()) {
      _loadSchedulerFromStorage().then((_) => notifyListeners());
    } else {
      _loadEditCallPlanIfNeeded().then((_) => _loadSchedulerFromStorage()).then((_) => notifyListeners());
    }
  }

  void addAgentToSelectedDay(AgentMapModel agent) {
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    final list = _assignedAgentsByDate.putIfAbsent(dateKey, () => []);
    final exists = list.any((item) => item.agentNumber == agent.agentNumber);
    if (!exists) {
      list.add(agent);
      notifyListeners();
    }
  }

  bool addAgentToSelectedDayWithResult(AgentMapModel agent) {
    final existsGlobally = _assignedAgentsByDate.values.any(
      (list) => list.any((item) => item.agentNumber == agent.agentNumber),
    );
    if (existsGlobally) return false;

    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    final list = _assignedAgentsByDate.putIfAbsent(dateKey, () => []);
    list.add(agent);
    notifyListeners();
    _persistSchedulerToStorage();
    
    // Update map marker colors (scheduled = green)
    onMapVisibilityUpdate?.call(scheduledAgentNumbers);
    
    return true;
  }

  /// Callback to notify when scheduled agents change (for map marker colors: green = scheduled).
  void Function(List<String> scheduledAgentNumbers)? onMapVisibilityUpdate;

  Future<void> removeAgentFromSelectedDay(AgentMapModel agent) async {
    clearError();
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    final list = _assignedAgentsByDate[dateKey];
    if (list == null) return;

    final bool needsApiCall = _isEditMode() &&
        agent.visitId != null &&
        agent.visitId!.isNotEmpty;

    if (needsApiCall && _isRemovingAgent) return;

    if (needsApiCall) {
      _isRemovingAgent = true;
      notifyListeners();
    }

    list.removeWhere((item) => item.agentNumber == agent.agentNumber);
    notifyListeners();
    _persistSchedulerToStorage();

    // Update map marker colors (scheduled = green; removed = status color)
    onMapVisibilityUpdate?.call(scheduledAgentNumbers);

    if (!_isEditMode()) return;
    final visitId = agent.visitId;
    if (visitId == null || visitId.isEmpty) return;

    try {
      final updateSuccess = await _updateVisitStatus(visitId);
      if (updateSuccess) {
        await _fetchCallPlanForWeek();
        // Re-merge any locally-added agents (from Refine Search) that have no
        // visitId and are therefore not returned by the API response.
        await _loadSchedulerFromStorage();
        notifyListeners();
        try {
          await _authRepository.saveRepCallPlanAsObject();
        } catch (error) {
          print('CallPlanTableView: Error refreshing rep call plan cache: $error');
        }
      }
    } finally {
      if (needsApiCall) {
        _isRemovingAgent = false;
        notifyListeners();
      }
    }
  }

  void reorderSelectedDayAgents(int oldIndex, int newIndex) {
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    final list = _assignedAgentsByDate[dateKey];
    if (list == null) return;
    if (newIndex > oldIndex) {
      newIndex -= 1;
    }
    final item = list.removeAt(oldIndex);
    list.insert(newIndex, item);
    notifyListeners();
    _persistSchedulerToStorage();
  }

  List<AgentMapModel> get selectedDayAgents {
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    return _assignedAgentsByDate[dateKey] ?? [];
  }

  bool get hasAnyAgents {
    return _assignedAgentsByDate.values.any((list) => list.isNotEmpty);
  }

  Map<String, List<AgentMapModel>> get assignedAgentsByDate {
    return Map.from(_assignedAgentsByDate);
  }

  Future<bool> createCallPlan() async {
    if (_isCreatingCallPlan) return false;
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) {
      setError('Username is missing');
      return false;
    }

    if (!_isEditMode()) {
      final hasExisting = await _hasExistingCallPlanForWeek(username);
      if (hasExisting) {
        setError('Call plan already exists for this week');
        return false;
      }
    }

    final callPlanPayload = _buildCallPlanPayload();
    if (callPlanPayload.isEmpty) {
      setError('Please add at least one agent');
      return false;
    }
    print('CallPlanTableView: createCallPlan payload: '
        '${jsonEncode(callPlanPayload)}');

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
        print('CallPlanTableView: Error saving rep call plan: $error');
      }
      // Clear all stored data after successful creation or update so list/map are empty
      // until user does Refine Search again in the edit module
      await _clearAgents();
      await clearStoredResults();
      await clearStoredSearchLocation();
      await clearStoredDateRange();
      await clearStoredSelectedDay();
      await clearOrigin();
      await clearSchedulerStorage();
      _assignedAgentsByDate.clear();
      notifyListeners();
      return true;
    }

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
    }

    return false;
  }

  String _dateKeyForIndex(int index) {
    final date = _weekStart.add(Duration(days: index));
    return DateFormat('yyyy-MM-dd').format(date);
  }

  List<Map<String, dynamic>> _buildCallPlanPayload() {
    final formatter = DateFormat('yyyyMMdd');
    final payload = <Map<String, dynamic>>[];

    for (var i = 0; i < 5; i++) {
      final dateKey = _dateKeyForIndex(i);
      final agentsForDay = _assignedAgentsByDate[dateKey] ?? [];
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

  Future<void> _loadAgentsFromStorage() async {
    final raw = _storageService.getString(resultsStorageKey);
    if (raw == null || raw.isEmpty) {
      _agents = [];
      _agentSearchQuery = ''; // Clear any stale client-side filter
      return;
    }
    try {
      final json = jsonDecode(raw) as Map<String, dynamic>;
      final agentList = (json['agents'] as List<dynamic>? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(AgentMapModel.fromJson)
          .toList();
      _agents = agentList;
      _agentSearchQuery = ''; // Reset filter on fresh data load
    } catch (e) {
      _agents = [];
      _agentSearchQuery = '';
    }
  }

  String? _getSchedulerStorageKey() {
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) return null;
    return StorageService.callPlanSchedulerKey(username);
  }

  /// Load persisted scheduler (assigned agents by date) for current week and user.
  /// Create mode: replaces _assignedAgentsByDate with stored data.
  /// Edit mode: merges stored agents into _assignedAgentsByDate (adds agents not already from API).
  Future<void> _loadSchedulerFromStorage() async {
    final key = _getSchedulerStorageKey();
    if (key == null) return;
    final raw = _storageService.getString(key);
    if (raw == null || raw.isEmpty) return;
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>?;
      if (decoded == null) return;
      final weekKey = DateFormat('yyyy-MM-dd').format(_weekStart);
      final weekData = decoded[weekKey];
      if (weekData is! Map<String, dynamic>) return;

      if (!_isEditMode()) {
        _assignedAgentsByDate.clear();
      }

      for (final entry in weekData.entries) {
        final dateKey = entry.key;
        final list = entry.value;
        if (list is! List<dynamic>) continue;
        final agents = list
            .whereType<Map<String, dynamic>>()
            .map(AgentMapModel.fromJson)
            .toList();
        if (agents.isEmpty) continue;

        if (_isEditMode()) {
          final existing = _assignedAgentsByDate[dateKey] ?? [];
          final existingNumbers = existing.map((a) => a.agentNumber).toSet();
          for (final agent in agents) {
            if (!existingNumbers.contains(agent.agentNumber)) {
              existing.add(agent);
              existingNumbers.add(agent.agentNumber);
            }
          }
          if (existing.isNotEmpty) {
            _assignedAgentsByDate[dateKey] = existing;
          }
        } else {
          _assignedAgentsByDate[dateKey] = agents;
        }
      }
    } catch (e) {
      // Ignore parse errors; keep existing in-memory state
    }
  }

  /// Persist current week's scheduler (assigned agents by date) for current user.
  Future<void> _persistSchedulerToStorage() async {
    final key = _getSchedulerStorageKey();
    if (key == null) return;
    final weekKey = DateFormat('yyyy-MM-dd').format(_weekStart);
    final Map<String, dynamic> allWeeks = {};
    final raw = _storageService.getString(key);
    if (raw != null && raw.isNotEmpty) {
      try {
        final decoded = jsonDecode(raw) as Map<String, dynamic>?;
        if (decoded != null) {
          allWeeks.addAll(decoded);
        }
      } catch (_) {}
    }
    final weekData = <String, dynamic>{};
    for (final entry in _assignedAgentsByDate.entries) {
      weekData[entry.key] =
          entry.value.map((a) => a.toJson()).toList();
    }
    allWeeks[weekKey] = weekData;
    await _storageService.saveString(key, jsonEncode(allWeeks));
  }

  bool _hasStoredResults() {
    final raw = _storageService.getString(resultsStorageKey);
    return raw != null && raw.isNotEmpty;
  }

  Future<void> _clearAgents() async {
    _agents = [];
    await _storageService.remove(resultsStorageKey);
    notifyListeners();
  }

  Future<void> _loadWeekStartFromStorage() async {
    final stored = _storageService.getString(startDateStorageKey);
    if (stored == null || stored.isEmpty) {
      _weekStart = _mondayFor(DateTime.now());
      return;
    }
    try {
      final date = DateTime.parse(stored);
      _weekStart = _mondayFor(date);
    } catch (e) {
      _weekStart = _mondayFor(DateTime.now());
    }
  }

  String _tableWeekKeyString() =>
      DateFormat('yyyy-MM-dd').format(_weekStart);

  Future<void> persistTableSelectedDay() async {
    final payload = jsonEncode({
      'weekStart': _tableWeekKeyString(),
      'dayIndex': _selectedDayIndex.clamp(0, 4),
    });
    await _storageService.saveString(selectedDayStorageKey, payload);
  }

  Future<void> _restoreTableSelectedDayFromStorage() async {
    final raw = _storageService.getString(selectedDayStorageKey);
    if (raw == null || raw.isEmpty) return;
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>?;
      if (map == null) return;
      final week = map['weekStart'] as String?;
      final dayRaw = map['dayIndex'];
      if (week == null || dayRaw == null) return;
      if (week != _tableWeekKeyString()) return;
      final dayIndex = dayRaw is int
          ? dayRaw
          : int.tryParse(dayRaw.toString()) ?? 0;
      _selectedDayIndex = dayIndex.clamp(0, 4);
    } catch (_) {}
  }

  Future<void> clearStoredSelectedDay() async {
    await _storageService.remove(selectedDayStorageKey);
  }

  Future<void> _loadEditCallPlanIfNeeded() async {
    if (!_isEditMode()) return;
    await _fetchCallPlanForWeek();
  }

  Future<bool> _hasExistingCallPlanForWeek(String username) async {
    final formatter = DateFormat('yyyyMMdd');
    final startDate = formatter.format(_weekStart);
    final endDate = formatter.format(_weekStart.add(const Duration(days: 4)));

    final result = await _getCallPlanUseCase.call(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: 'N',
    );

    if (result.runtimeType.toString().contains('Right')) {
      final entity = (result as dynamic).value;
      final rawData = entity.rawData as Map<String, dynamic>;
      return rawData.values.any(
        (value) => value is List && value.isNotEmpty,
      );
    }

    return false;
  }

  Future<void> _fetchCallPlanForWeek() async {
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) {
      setError('Username is missing');
      return;
    }

    setLoading(true);
    clearError();

    final formatter = DateFormat('yyyyMMdd');
    final startDate = formatter.format(_weekStart);
    final endDate = formatter.format(_weekStart.add(const Duration(days: 4)));

    final result = await _getCallPlanUseCase.call(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: 'N',
    );

    setLoading(false);

    if (result.runtimeType.toString().contains('Right')) {
      final entity = (result as dynamic).value;
      _assignedAgentsByDate
        ..clear()
        ..addAll(_mapVisitsByDate(entity.rawData));
      notifyListeners();
      return;
    }

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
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

  void _loadSearchLocation() {
    final lat = _storageService.getString(searchLatStorageKey);
    final lng = _storageService.getString(searchLngStorageKey);
    if (lat != null && lng != null) {
      _searchLatitude = double.tryParse(lat);
      _searchLongitude = double.tryParse(lng);
      _searchName = _storageService.getString(searchNameStorageKey);
    }
  }

  bool _isEditMode() {
    final flowMode = _storageService.getString(flowModeStorageKey);
    if (flowMode == 'edit') return true;
    return _storageService.getString(originStorageKey) == 'plan';
  }

  Future<bool> _updateVisitStatus(String visitId) async {
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) {
      setError('Username is missing');
      return false;
    }

    final visitsPayload = jsonEncode([
      {
        'visit_id': int.tryParse(visitId) ?? visitId,
        'visit_status': 'C',
      }
    ]);
    print('CallPlanTableView: updateVisits payload: $visitsPayload');

    final result = await _updateCallPlanVisitsUseCase.call(
      username: username,
      visits: visitsPayload,
    );

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
      return false;
    }
    
    // Update was successful
    return true;
  }

  Map<String, List<AgentMapModel>> _mapVisitsByDate(
    Map<String, dynamic> rawData,
  ) {
    final mapped = <String, List<AgentMapModel>>{};
    final keyParser = DateFormat('MM/dd/yyyy');
    final keyFormatter = DateFormat('yyyy-MM-dd');

    rawData.forEach((key, value) {
      if (value is! List) return;
      DateTime? parsedDate;
      try {
        parsedDate = keyParser.parse(key);
      } catch (_) {
        parsedDate = null;
      }
      if (parsedDate == null) return;
      final dateKey = keyFormatter.format(parsedDate);
      final agents = value
          .whereType<Map<String, dynamic>>()
          .map(_agentFromCallPlanJson)
          .toList();
      if (agents.isNotEmpty) {
        mapped[dateKey] = agents;
      }
    });

    return mapped;
  }

  AgentMapModel _agentFromCallPlanJson(Map<String, dynamic> json) {
    return AgentMapModel(
      visitId: json['VisitId']?.toString(),
      agentNumber: json['AgentNumber']?.toString() ?? '',
      agentName1: json['AgentName']?.toString() ?? '',
      agentAddress1: json['AgentAddress']?.toString(),
      agentCity: json['AgentCity']?.toString(),
      agentState: json['AgentState']?.toString(),
      agentZip1: json['AgentZIP']?.toString(),
      agentCurrentStatus: json['AgentCurrentStatus']?.toString(),
      agentStatus: json['AgentStatus']?.toString(),
      agentSuspCode: json['AgentSuspCode']?.toString(),
      mktRepUsername: json['AgentMktRep']?.toString(),
      lat: json['AgentLatitude']?.toString(),
      long: json['AgentLongitude']?.toString(),
      agentSunOpenTime: json['SunOpen']?.toString(),
      agentSunCloseTime: json['SunClose']?.toString(),
      agentMonOpenTime: json['MonOpen']?.toString(),
      agentMonCloseTime: json['MonClose']?.toString(),
      agentTuesOpenTime: json['TuesOpen']?.toString(),
      agentTuesCloseTime: json['TuesClose']?.toString(),
      agentWedOpenTime: json['WedOpen']?.toString(),
      agentWedCloseTime: json['WedClose']?.toString(),
      agentThurOpenTime: json['ThurOpen']?.toString(),
      agentThurCloseTime: json['ThurClose']?.toString(),
      agentFriOpenTime: json['FriOpen']?.toString(),
      agentFriCloseTime: json['FriClose']?.toString(),
      agentSatOpenTime: json['SatOpen']?.toString(),
      agentSatCloseTime: json['SatClose']?.toString(),
    );
  }

  static DateTime _mondayFor(DateTime date) {
    return DateTime(date.year, date.month, date.day)
        .subtract(Duration(days: date.weekday - DateTime.monday));
  }

  /// Calculate appropriate zoom level to show all agents within 400 radius
  /// Returns a zoom level between 1-20 that fits all agents on the map
  int? calculateMapZoom() {
    final centerLat = mapLatitude;
    final centerLng = mapLongitude;
    
    if (centerLat == null || centerLng == null) {
      return null;
    }

    // Use all agents for map view (all markers are shown; scheduled = green, others = status color)
    final validAgents = allAgentsForMap.where((agent) {
      final lat = agent.lat != null ? double.tryParse(agent.lat!) : null;
      final lng = agent.long != null ? double.tryParse(agent.long!) : null;
      return lat != null && lng != null;
    }).toList();

    if (validAgents.isEmpty) {
      return null;
    }

    // Calculate the maximum distance from center to any agent
    double maxDistance = 0.0;
    double minLat = centerLat;
    double maxLat = centerLat;
    double minLng = centerLng;
    double maxLng = centerLng;

    for (final agent in validAgents) {
      final lat = double.parse(agent.lat!);
      final lng = double.parse(agent.long!);
      
      // Update bounds
      minLat = math.min(minLat, lat);
      maxLat = math.max(maxLat, lat);
      minLng = math.min(minLng, lng);
      maxLng = math.max(maxLng, lng);
      
      // Calculate distance using Haversine formula
      final distance = _calculateDistance(centerLat, centerLng, lat, lng);
      maxDistance = math.max(maxDistance, distance);
    }

    // Add padding to ensure all agents are visible (add 40% buffer for more zoom out)
    maxDistance = maxDistance * 1.4;

    // Calculate zoom level based on distance
    // For 400 meters radius, we want to show approximately that area with more zoom out
    // Google Maps zoom levels approximate:
    // Zoom 20: ~0.5m per pixel
    // Zoom 15: ~5m per pixel  
    // Zoom 10: ~500m per pixel
    // Zoom 5: ~50km per pixel
    
    // Convert distance (in meters) to appropriate zoom level (reduced by 2-3 levels for more zoom out)
    int zoom;
    if (maxDistance < 100) {
      // Very close agents (< 100m)
      zoom = 13;
    } else if (maxDistance < 200) {
      // Close agents (100-200m)
      zoom = 12;
    } else if (maxDistance < 400) {
      // Medium distance (200-400m) - target range
      zoom = 11;
    } else if (maxDistance < 800) {
      // Medium-far (400-800m)
      zoom = 10;
    } else if (maxDistance < 1600) {
      // Far (800-1600m)
      zoom = 9;
    } else if (maxDistance < 3200) {
      // Very far (1.6-3.2km)
      zoom = 8;
    } else {
      // Extremely far (> 3.2km)
      zoom = 7;
    }

    // Ensure zoom is within valid range (1-20)
    zoom = math.max(1, math.min(20, zoom));

    // Alternative: Calculate based on bounding box
    // This ensures all agents fit in view (reduced by 2-3 levels for more zoom out)
    final latDiff = maxLat - minLat;
    final lngDiff = maxLng - minLng;
    final maxDiff = math.max(latDiff, lngDiff);

    // Calculate zoom based on bounding box
    // This is more accurate for fitting all markers
    int boundingBoxZoom;
    if (maxDiff < 0.001) {
      // Very small area (< 0.001 degrees ≈ 111m)
      boundingBoxZoom = 13;
    } else if (maxDiff < 0.002) {
      // Small area (0.001-0.002 degrees ≈ 111-222m)
      boundingBoxZoom = 12;
    } else if (maxDiff < 0.005) {
      // Medium area (0.002-0.005 degrees ≈ 222-555m)
      boundingBoxZoom = 11;
    } else if (maxDiff < 0.01) {
      // Medium-large area (0.005-0.01 degrees ≈ 555m-1.1km)
      boundingBoxZoom = 10;
    } else if (maxDiff < 0.02) {
      // Large area (0.01-0.02 degrees ≈ 1.1-2.2km)
      boundingBoxZoom = 9;
    } else if (maxDiff < 0.05) {
      // Very large area (0.02-0.05 degrees ≈ 2.2-5.5km)
      boundingBoxZoom = 8;
    } else {
      // Extremely large area (> 0.05 degrees ≈ > 5.5km)
      boundingBoxZoom = 7;
    }

    // Use the more conservative (lower zoom = more zoomed out) of the two calculations
    // This ensures all agents are visible
    final finalZoom = math.min(zoom, boundingBoxZoom);
    
    print('📍 Map zoom calculation: maxDistance=${maxDistance.toStringAsFixed(0)}m, maxDiff=${maxDiff.toStringAsFixed(6)}°, calculated zoom=$finalZoom');
    
    return finalZoom;
  }

  /// Calculate distance between two points using Haversine formula
  /// Returns distance in meters
  double _calculateDistance(double lat1, double lon1, double lat2, double lon2) {
    const double earthRadius = 6371000; // Earth radius in meters
    
    final dLat = _toRadians(lat2 - lat1);
    final dLon = _toRadians(lon2 - lon1);
    
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(_toRadians(lat1)) * math.cos(_toRadians(lat2)) *
        math.sin(dLon / 2) * math.sin(dLon / 2);
    
    final c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
    
    return earthRadius * c;
  }

  double _toRadians(double degrees) {
    return degrees * (math.pi / 180);
  }
}
