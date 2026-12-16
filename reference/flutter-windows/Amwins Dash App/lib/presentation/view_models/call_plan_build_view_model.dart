import 'dart:convert';

import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/location_service.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/services/user_data_service.dart';
import 'package:dash/domain/usecases/search_call_plan_build_usecase.dart';
import 'package:geolocator/geolocator.dart';

import 'base_view_model.dart';

class CallPlanBuildViewModel extends BaseViewModel {
  static const String resultsStorageKey = 'call_plan_build_results';
  static const String originStorageKey = 'call_plan_tableview_origin';
  static const String searchLatStorageKey = 'call_plan_search_latitude';
  static const String searchLngStorageKey = 'call_plan_search_longitude';
  static const String searchNameStorageKey = 'call_plan_search_name';

  final LocationService _locationService;
  final NetworkService _networkService;
  final StorageService _storageService;
  final UserDataService _userDataService;
  final SearchCallPlanBuildUseCase _searchUseCase;

  CallPlanBuildViewModel(
    this._locationService,
    this._networkService,
    this._storageService,
    this._userDataService,
    this._searchUseCase,
  );

  double? _latitude;
  double? _longitude;
  String? _locationName;
  bool _isLocationLoading = false;

  bool _activeSelected = true;
  bool _suspendedSelected = false;
  bool _cancelledSelected = false;
  bool _assignedToMe = true;

  int _radius = 400;
  int _agentsCount = 200;

  static const int radiusMin = 10;
  static const int radiusMax = 1000;
  static const int agentsCountMax = 200;

  double? get latitude => _latitude;
  double? get longitude => _longitude;
  String? get locationName => _locationName;
  bool get isLocationLoading => _isLocationLoading;

  bool get activeSelected => _activeSelected;
  bool get suspendedSelected => _suspendedSelected;
  bool get cancelledSelected => _cancelledSelected;
  bool get assignedToMe => _assignedToMe;
  int get radius => _radius;
  int get agentsCount => _agentsCount;

  String? get userName => _userDataService.getFullName();

  Future<void> initializeLocation() async {
    _isLocationLoading = true;
    notifyListeners();

    final position = await _locationService.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.medium,
      timeLimit: 15,
    );
    if (position != null) {
      await _updateLocation(position.latitude, position.longitude);
      _isLocationLoading = false;
      notifyListeners();
      return;
    }

    final saved = await _locationService.getSavedLocation();
    if (saved != null) {
      _latitude = saved.latitude;
      _longitude = saved.longitude;
      _locationName = null;
      _isLocationLoading = false;
      notifyListeners();
      return;
    }

    final lastKnown = await _locationService.getLastKnownPosition();
    if (lastKnown != null) {
      await _updateLocation(lastKnown.latitude, lastKnown.longitude);
    }

    _isLocationLoading = false;
    notifyListeners();
  }

  Future<({double latitude, double longitude})?> resetToCurrentLocation() async {
    _isLocationLoading = true;
    notifyListeners();

    final position = await _locationService.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.medium,
      timeLimit: 15,
    );
    if (position != null) {
      await _updateLocation(position.latitude, position.longitude);
      await _clearSearchLocation();
      _isLocationLoading = false;
      notifyListeners();
      return (latitude: position.latitude, longitude: position.longitude);
    }

    final saved = await _locationService.getSavedLocation();
    if (saved != null) {
      _latitude = saved.latitude;
      _longitude = saved.longitude;
      _locationName = null;
      await _clearSearchLocation();
      _isLocationLoading = false;
      notifyListeners();
      return (latitude: saved.latitude, longitude: saved.longitude);
    }

    _isLocationLoading = false;
    notifyListeners();
    return null;
  }

  Future<({double latitude, double longitude, String? name})?> searchLocation({
    required String query,
    required String apiKey,
  }) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) return null;

    try {
      final url =
          '${ApiEndpoints.googleMapsGeocode(apiKey)}&address=${Uri.encodeComponent(trimmed)}';
      final response = await _networkService.get(url);
      final results = response['results'] as List<dynamic>? ?? [];
      if (results.isEmpty) return null;

      final first = results.first as Map<String, dynamic>;
      final geometry = first['geometry'] as Map<String, dynamic>? ?? {};
      final location = geometry['location'] as Map<String, dynamic>? ?? {};
      final latitude = (location['lat'] as num).toDouble();
      final longitude = (location['lng'] as num).toDouble();
      final name = first['formatted_address'] as String?;

      await _storeSearchLocation(latitude, longitude, name);

      return (latitude: latitude, longitude: longitude, name: name);
    } catch (e) {
      print('CallPlanBuildViewModel: Error searching location: $e');
      return null;
    }
  }

  void resetFilters() {
    _activeSelected = true;
    _suspendedSelected = false;
    _cancelledSelected = false;
    _assignedToMe = true;
    _radius = 400;
    _agentsCount = 200;
    notifyListeners();
  }

  void setRadius(int value) {
    final clamped = value.clamp(radiusMin, radiusMax);
    if (_radius == clamped) return;
    _radius = clamped;
    notifyListeners();
  }

  void setAgentsCount(int value) {
    final clamped = value.clamp(1, agentsCountMax);
    if (_agentsCount == clamped) return;
    _agentsCount = clamped;
    notifyListeners();
  }

  void setAssignedToMe(bool value) {
    if (_assignedToMe == value) return;
    _assignedToMe = value;
    notifyListeners();
  }

  void toggleActive(bool selected) => _updateStatusSelection(
        active: selected,
        suspended: _suspendedSelected,
        cancelled: _cancelledSelected,
      );

  void toggleSuspended(bool selected) => _updateStatusSelection(
        active: _activeSelected,
        suspended: selected,
        cancelled: _cancelledSelected,
      );

  void toggleCancelled(bool selected) => _updateStatusSelection(
        active: _activeSelected,
        suspended: _suspendedSelected,
        cancelled: selected,
      );

  Future<bool> showResults() async {
    if (_latitude == null || _longitude == null) {
      setError('Location is not available');
      return false;
    }

    setLoading(true);
    final statusParameter = _buildStatusParameter();
    final marketRep =
        _assignedToMe ? _userDataService.getLoginUsername() : null;
    final searchLocation = _getStoredSearchLocation();
    final latitude = searchLocation?.latitude ?? _latitude!;
    final longitude = searchLocation?.longitude ?? _longitude!;

    final result = await _searchUseCase.call(
      location: '${latitude.toStringAsFixed(6)}::${longitude.toStringAsFixed(6)}',
      numAgents: _agentsCount.clamp(1, agentsCountMax),
      radius: _radius,
      marketRep: marketRep,
      agentStatus: statusParameter == 'X' ? null : statusParameter,
    );

    setLoading(false);

    if (result.runtimeType.toString().contains('Right')) {
      final data = (result as dynamic).value as Map<String, dynamic>;
      await _storageService.saveString(resultsStorageKey, jsonEncode(data));
      return true;
    }

    if (result.runtimeType.toString().contains('Left')) {
      final error = (result as dynamic).value;
      final message = error?.message?.toString() ?? 'Unknown error';
      setError(message);
      print('CallPlanBuild: Search error: $message');
    }
    return false;
  }

  Future<void> setTableViewOrigin(String origin) async {
    await _storageService.saveString(originStorageKey, origin);
  }

  Future<void> resetAll() async {
    resetFilters();
    await resetToCurrentLocation();
  }

  Future<void> _updateLocation(
    double latitude,
    double longitude, {
    String? locationName,
  }) async {
    _latitude = latitude;
    _longitude = longitude;
    _locationName = locationName;
    await _locationService.saveLocation(latitude, longitude);
    notifyListeners();
  }

  Future<void> _storeSearchLocation(
    double latitude,
    double longitude,
    String? name,
  ) async {
    await _storageService.saveString(
      searchLatStorageKey,
      latitude.toString(),
    );
    await _storageService.saveString(
      searchLngStorageKey,
      longitude.toString(),
    );
    if (name != null && name.isNotEmpty) {
      await _storageService.saveString(searchNameStorageKey, name);
    } else {
      await _storageService.remove(searchNameStorageKey);
    }
  }

  Future<void> _clearSearchLocation() async {
    await _storageService.remove(searchLatStorageKey);
    await _storageService.remove(searchLngStorageKey);
    await _storageService.remove(searchNameStorageKey);
  }

  ({double latitude, double longitude})? _getStoredSearchLocation() {
    final lat = _storageService.getString(searchLatStorageKey);
    final lng = _storageService.getString(searchLngStorageKey);
    if (lat == null || lng == null) return null;
    final latitude = double.tryParse(lat);
    final longitude = double.tryParse(lng);
    if (latitude == null || longitude == null) return null;
    return (latitude: latitude, longitude: longitude);
  }

  void _updateStatusSelection({
    required bool active,
    required bool suspended,
    required bool cancelled,
  }) {
    if (!active && !suspended && !cancelled) {
      return;
    }
    _activeSelected = active;
    _suspendedSelected = suspended;
    _cancelledSelected = cancelled;
    notifyListeners();
  }

  String _buildStatusParameter() {
    final active = _activeSelected;
    final suspended = _suspendedSelected;
    final cancelled = _cancelledSelected;

    if (active && suspended && cancelled) return 'X';
    if (active && suspended) return 'A::S';
    if (active && cancelled) return 'A::C';
    if (cancelled && suspended) return 'C::S';
    if (active) return 'A';
    if (suspended) return 'S';
    if (cancelled) return 'C';
    return 'X';
  }
}
