import 'dart:convert';

import 'package:intl/intl.dart';

import '../../core/services/google_maps_directions_service.dart';
import '../../core/services/location_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/user_data_service.dart';
import '../../data/models/agent_map_modal.dart';
import '../../domain/usecases/get_call_plan_usecase.dart';
import 'base_view_model.dart';

class CallPlanWorkViewModel extends BaseViewModel {
  static const String startDateStorageKey = 'call_plan_selected_start_date';
  static const String endDateStorageKey = 'call_plan_selected_end_date';
  static const String workWeekStartKey = 'call_plan_work_week_start';
  /// Legacy single-week key – kept for migration/cleanup only.
  static const String workCheckedAgentsKey = 'call_plan_work_checked_agents';
  static const String workWeekAgentsKey = 'call_plan_work_week_agents';
  static const String workVisitedArrayKey =
      'callPlanWorkCheckListVisitedArray';

  /// Returns a per-week storage key for checked agents, e.g.
  /// `call_plan_work_checked_agents_2025-10-06`.
  static String _checkedAgentsKeyForWeek(DateTime weekStart) {
    return 'call_plan_work_checked_agents_${DateFormat('yyyy-MM-dd').format(weekStart)}';
  }

  final StorageService _storageService;
  final LocationService _locationService;
  final UserDataService _userDataService;
  final GetCallPlanUseCase _getCallPlanUseCase;

  CallPlanWorkViewModel(
    this._storageService,
    this._locationService,
    this._userDataService,
    this._getCallPlanUseCase,
  );

  int _selectedSegment = 0;
  int _selectedDayIndex = 0;
  DateTime _weekStart = _mondayFor(DateTime.now());
  double? _userLatitude;
  double? _userLongitude;
  final Map<String, List<AgentMapModel>> _assignedAgentsByDate = {};
  final Map<String, Map<String, dynamic>?> _routeDataByDate = {}; // Store route polyline and data
  final Set<String> _checkedAgentNumbers = {};
  final Set<String> _visitedEntries = {};

  int get selectedSegment => _selectedSegment;
  int get selectedDayIndex => _selectedDayIndex;
  DateTime get weekStart => _weekStart;
  double? get userLatitude => _userLatitude;
  double? get userLongitude => _userLongitude;

  List<DateTime> get weekDays =>
      List.generate(5, (index) => _weekStart.add(Duration(days: index)));

  String get dateRangeLabel {
    final formatter = DateFormat('MMM d');
    final endDate = _weekStart.add(const Duration(days: 4));
    return '${formatter.format(_weekStart)} - ${formatter.format(endDate)}';
  }

  bool get isCurrentWeek => _isSameWeek(_weekStart, _mondayFor(DateTime.now()));

  /// True for the current week AND any future week.
  /// Checkboxes and checked-state storage are active for these weeks.
  bool get isCurrentOrFutureWeek {
    final todayMonday = _mondayFor(DateTime.now());
    // A week is current-or-future when its Monday is ≥ today's Monday.
    return !_weekStart.isBefore(todayMonday);
  }

  /// True only for weeks that have already ended (past weeks).
  bool get isPastWeek => _weekStart.isBefore(_mondayFor(DateTime.now()));

  List<AgentMapModel> get selectedDayAgents {
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    return _assignedAgentsByDate[dateKey] ?? [];
  }

  List<AgentMapModel> get allWeekAgents =>
      _assignedAgentsByDate.values.expand((list) => list).toList();

  Map<String, dynamic>? getRouteDataForSelectedDay() {
    final dateKey = _dateKeyForIndex(_selectedDayIndex);
    return _routeDataByDate[dateKey];
  }

  bool isAgentChecked(String agentNumber) {
    return _checkedAgentNumbers.contains(agentNumber);
  }

  /// Agent numbers whose checkbox is checked (for map: green = checked).
  List<String> get checkedAgentNumbers => _checkedAgentNumbers.toList();

  /// Called when checked agents change so the map can update marker colors.
  void Function(List<String> checkedAgentNumbers)? onCheckedAgentsUpdate;

  Future<void> loadData({String? apiKey}) async {
    setLoading(true);
    await _loadWeekStartFromStorage();
    await _ensureCurrentWeekStorage();
    await _loadCheckedAgents();
    await _loadUserLocation();
    await _fetchCallPlanForWeek(apiKey: apiKey);
    setLoading(false);
    onCheckedAgentsUpdate?.call(checkedAgentNumbers);
  }

  void setSegment(int index) {
    if (_selectedSegment == index) return;
    _selectedSegment = index;
    notifyListeners();
  }

  void selectDay(int index, {String? apiKey}) {
    if (_selectedDayIndex == index) return;
    _selectedDayIndex = index;
    notifyListeners();
    // Optimize route for selected day if API key is provided
    if (apiKey != null && apiKey.isNotEmpty) {
      final dateKey = _dateKeyForIndex(index);
      if (_routeDataByDate[dateKey] == null && _assignedAgentsByDate[dateKey] != null) {
        optimizeDay(index, apiKey: apiKey);
      }
    }
  }

  void goPrevWeek({String? apiKey}) {
    _weekStart = _weekStart.subtract(const Duration(days: 7));
    _selectedDayIndex = 0;
    _assignedAgentsByDate.clear();
    _routeDataByDate.clear();
    _checkedAgentNumbers.clear();
    _visitedEntries.clear();
    notifyListeners();
    _loadCheckedAgents();
    _fetchCallPlanForWeek(apiKey: apiKey);
  }

  void goNextWeek({String? apiKey}) {
    _weekStart = _weekStart.add(const Duration(days: 7));
    _selectedDayIndex = 0;
    _assignedAgentsByDate.clear();
    _routeDataByDate.clear();
    _checkedAgentNumbers.clear();
    _visitedEntries.clear();
    notifyListeners();
    _loadCheckedAgents();
    _fetchCallPlanForWeek(apiKey: apiKey);
  }

  Future<void> toggleAgentChecked(AgentMapModel agent, bool isChecked) async {
    // Checkboxes are active for the current week and all future weeks.
    // Past weeks cannot be toggled.
    if (isPastWeek) return;
    final agentNumber = agent.agentNumber;
    if (agentNumber.isEmpty) return;
    final visitId = agent.visitId;
    final visitDate = DateFormat('MM/dd/yyyy')
        .format(_weekStart.add(Duration(days: _selectedDayIndex)));
    final visitedEntry =
        (visitId == null || visitId.isEmpty) ? null : '$visitDate$visitId';
    if (isChecked) {
      _checkedAgentNumbers.add(agentNumber);
      if (visitedEntry != null) {
        _visitedEntries.add(visitedEntry);
      }
    } else {
      _checkedAgentNumbers.remove(agentNumber);
      if (visitedEntry != null) {
        _visitedEntries.remove(visitedEntry);
      }
    }
    await _storeCheckedAgents();
    await _storeVisitedEntries();
    print('CallPlanWork: callPlanWorkCheckListVisitedArray '
        '${_visitedEntries.toList()}');
    notifyListeners();
    onCheckedAgentsUpdate?.call(checkedAgentNumbers);
  }

  Future<void> persistWeekRange() async {
    await _storageService.saveString(
      startDateStorageKey,
      _weekStart.toIso8601String(),
    );
    await _storageService.saveString(
      endDateStorageKey,
      _weekStart.add(const Duration(days: 4)).toIso8601String(),
    );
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
    } catch (_) {
      _weekStart = _mondayFor(DateTime.now());
    }
  }

  Future<void> _ensureCurrentWeekStorage() async {
    final currentWeekStart = _mondayFor(DateTime.now());
    final storedWeek = _storageService.getString(workWeekStartKey);
    final currentIso = currentWeekStart.toIso8601String();

    if (storedWeek != currentIso) {
      // Week has rolled over – update the anchor key.
      await _storageService.saveString(workWeekStartKey, currentIso);

      // Erase the legacy single-key checked agents (migration cleanup).
      await _storageService.remove(workCheckedAgentsKey);
      await _storageService.remove(workWeekAgentsKey);
      _checkedAgentNumbers.clear();

      // Erase per-week checked-agent keys that belong to past weeks.
      await _cleanUpPastWeekCheckedAgents(currentWeekStart);

      // DO NOT remove workVisitedArrayKey - it should persist across weeks and logins
    }
  }

  /// Removes `call_plan_work_checked_agents_<YYYY-MM-DD>` keys whose week
  /// has already ended (i.e. the stored Monday is before [currentWeekStart]).
  Future<void> _cleanUpPastWeekCheckedAgents(DateTime currentWeekStart) async {
    // We look back up to 52 weeks to catch any lingering stale keys.
    for (int weeksBack = 1; weeksBack <= 52; weeksBack++) {
      final pastMonday =
          currentWeekStart.subtract(Duration(days: 7 * weeksBack));
      final key = _checkedAgentsKeyForWeek(pastMonday);
      final existing = _storageService.getString(key);
      if (existing != null) {
        await _storageService.remove(key);
        print('CallPlanWork: Removed stale past-week key $key');
      }
    }
  }

  Future<void> _loadCheckedAgents() async {
    // Past weeks have no checkbox state – clear everything and bail out.
    if (isPastWeek) {
      _checkedAgentNumbers.clear();
      _visitedEntries.clear();
      return;
    }

    // Load per-week checked agents for the currently displayed week.
    final weekKey = _checkedAgentsKeyForWeek(_weekStart);
    final raw = _storageService.getString(weekKey);
    if (raw == null || raw.isEmpty) {
      _checkedAgentNumbers.clear();
    } else {
      try {
        final decoded = jsonDecode(raw) as List<dynamic>;
        _checkedAgentNumbers
          ..clear()
          ..addAll(decoded.map((item) => item.toString()));
      } catch (_) {
        _checkedAgentNumbers.clear();
      }
    }

    // Visited entries are shared across all weeks (historical log).
    final visitedRaw = _storageService.getString(workVisitedArrayKey);
    if (visitedRaw == null || visitedRaw.isEmpty) {
      _visitedEntries.clear();
      return;
    }
    try {
      final decoded = jsonDecode(visitedRaw) as List<dynamic>;
      _visitedEntries
        ..clear()
        ..addAll(decoded.map((item) => item.toString()));
    } catch (_) {
      _visitedEntries.clear();
    }
  }

  Future<void> _storeCheckedAgents() async {
    // Only persist for current week and future weeks; past weeks are read-only.
    if (isPastWeek) return;
    final weekKey = _checkedAgentsKeyForWeek(_weekStart);
    final list = _checkedAgentNumbers.toList();
    await _storageService.saveString(weekKey, jsonEncode(list));
  }

  Future<void> _storeVisitedEntries() async {
    // Only persist for current week and future weeks; past weeks are read-only.
    if (isPastWeek) return;
    final list = _visitedEntries.toList();
    await _storageService.saveString(workVisitedArrayKey, jsonEncode(list));
  }

  Future<void> _storeWeekAgentsIfCurrent() async {
    if (isPastWeek) return;
    final agents = allWeekAgents.map((agent) => agent.toJson()).toList();
    await _storageService.saveString(workWeekAgentsKey, jsonEncode(agents));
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

  Future<void> _fetchCallPlanForWeek({String? apiKey}) async {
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
      await _storeWeekAgentsIfCurrent();
      // Restore checked state from visited entries after loading agents
      _restoreCheckedStateFromVisitedEntries();
      
      // Optimize routes for all days if API key is provided
      if (apiKey != null && apiKey.isNotEmpty) {
        await optimizeAllDays(apiKey: apiKey);
      }
      
      notifyListeners();
      return;
    }

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
    }
  }

  String _dateKeyForIndex(int index) {
    final date = _weekStart.add(Duration(days: index));
    return DateFormat('yyyy-MM-dd').format(date);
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

  static bool _isSameWeek(DateTime a, DateTime b) {
    return _mondayFor(a) == _mondayFor(b);
  }

  static DateTime _mondayFor(DateTime date) {
    return DateTime(date.year, date.month, date.day)
        .subtract(Duration(days: date.weekday - DateTime.monday));
  }

  /// Restore checked state from visited entries.
  /// This matches agents with their visitId and date to restore checked state
  /// after loading call plan data. Applies to the current week and future weeks.
  void _restoreCheckedStateFromVisitedEntries() {
    if (isPastWeek || _visitedEntries.isEmpty) {
      return;
    }

    // Clear and rebuild checked agent numbers from visited entries
    _checkedAgentNumbers.clear();

    // Date formatter for matching (MM/dd/yyyy format used in visited entries)
    final dateFormatter = DateFormat('MM/dd/yyyy');

    // Iterate through all agents in the week
    for (final dateKey in _assignedAgentsByDate.keys) {
      final agents = _assignedAgentsByDate[dateKey] ?? [];
      
      // Parse the date key (yyyy-MM-dd) to match with visited entry format (MM/dd/yyyy)
      DateTime? parsedDate;
      try {
        parsedDate = DateFormat('yyyy-MM-dd').parse(dateKey);
      } catch (_) {
        continue;
      }
      
      final visitDate = dateFormatter.format(parsedDate);
      
      // Check each agent against visited entries
      for (final agent in agents) {
        final visitId = agent.visitId;
        if (visitId != null && visitId.isNotEmpty) {
          final visitedEntry = '$visitDate$visitId';
          if (_visitedEntries.contains(visitedEntry)) {
            // This agent was checked, add to checked set
            _checkedAgentNumbers.add(agent.agentNumber);
          }
        }
      }
    }

    // Store the restored checked agents
    _storeCheckedAgents();
    
    print('CallPlanWork: Restored ${_checkedAgentNumbers.length} checked agents from visited entries');
  }

  /// Optimize route for a specific day
  Future<void> optimizeDay(int dayIndex, {required String apiKey}) async {
    final dateKey = _dateKeyForIndex(dayIndex);
    final agents = _assignedAgentsByDate[dateKey] ?? [];
    
    if (agents.isEmpty) {
      _routeDataByDate[dateKey] = null;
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
      notifyListeners();
      print('✅ CallPlanWork: Route optimized for day $dayIndex (${dateKey})');
    } catch (e) {
      print('❌ CallPlanWork: Error optimizing route for day $dayIndex: $e');
      setError('Failed to optimize route: $e');
      _routeDataByDate[dateKey] = null;
    } finally {
      setLoading(false);
    }
  }

  /// Optimize routes for all days that have agents
  Future<void> optimizeAllDays({required String apiKey}) async {
    _routeDataByDate.clear();

    if (apiKey.isEmpty) {
      print('⚠️ CallPlanWork: Google Maps API key not provided');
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
        notifyListeners();
      } catch (e) {
        print('❌ CallPlanWork: Error optimizing route for day $i: $e');
        _routeDataByDate[dateKey] = null;
      }
    }
  }
}
