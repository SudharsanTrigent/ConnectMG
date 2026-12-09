import 'dart:convert';
import 'storage_service.dart';
import '../utils/date_helper.dart';

/// Service to manage call plan work checklist state
/// Equivalent to Alloy.Globals.getCheckList() and related functions in Titanium
class CallPlanWorkCheckListService {
  final StorageService _storageService;

  static const String _checkListDateKey = 'callPlanWorkCheckListDate';
  static const String _visitedArrayKey = 'callPlanWorkCheckListVisitedArray';

  // Runtime variable to store visited array (equivalent to Alloy.Globals.callPlanWorkCheckListVisitedArray)
  List<String> _callPlanWorkCheckListVisitedArray = [];

  CallPlanWorkCheckListService(this._storageService);

  /// Get the visited array (runtime variable)
  List<String> get callPlanWorkCheckListVisitedArray => _callPlanWorkCheckListVisitedArray;

  /// Set the visited array (runtime variable)
  void setCallPlanWorkCheckListVisitedArray(List<String> array) {
    _callPlanWorkCheckListVisitedArray = array;
  }

  /// Get call plan work checklist
  /// Equivalent to Alloy.Globals.getCheckList()
  /// On every launch, ensures local property to track call plan work list exists
  Future<void> getCheckList() async {
    try {
      // Get start of this week (Sunday) in YYYYMMDD format
      final startOfThisWeek = DateHelper.getStartOfWeekFormatted();

      // Check if callPlanWorkCheckListDate property exists
      final savedDate = _storageService.getString(_checkListDateKey);

      if (savedDate != null && savedDate.isNotEmpty) {
        // Property exists - check if it matches current week
        if (startOfThisWeek != savedDate) {
          // Week changed - update date but preserve visited array
          print(' CallPlanWorkCheckListService: Week changed ($savedDate -> $startOfThisWeek), updating date but preserving visited array');
          // Update the date but preserve the visited array
          await _storageService.saveString(_checkListDateKey, startOfThisWeek);
          // Load existing visited array (don't clear it)
          await _loadVisitedArray();
        } else {
          // Same week - already updated, just load the visited array
          print(' CallPlanWorkCheckListService: Same week, loading existing checklist');
          await _loadVisitedArray();
        }
      } else {
        // Property doesn't exist - initialize checklist
        print(' CallPlanWorkCheckListService: Checklist date not found, initializing');
        await initCallPlanWorkCheckList();
      }
    } catch (e) {
      print(' CallPlanWorkCheckListService: Error in getCheckList: $e');
      // Initialize on error to ensure state is valid, but preserve existing data if possible
      try {
        await _loadVisitedArray();
        // Only initialize date if it doesn't exist
        final existingDate = _storageService.getString(_checkListDateKey);
        if (existingDate == null || existingDate.isEmpty) {
          final startOfThisWeek = DateHelper.getStartOfWeekFormatted();
          await _storageService.saveString(_checkListDateKey, startOfThisWeek);
        }
      } catch (loadError) {
        print(' CallPlanWorkCheckListService: Error loading visited array, initializing: $loadError');
        await initCallPlanWorkCheckList();
      }
    }
  }

  /// Initialize call plan work checklist
  /// Equivalent to Alloy.Globals.initCallPlanWorkCheckList()
  Future<void> initCallPlanWorkCheckList() async {
    try {
      // Get start of this week (Sunday) in YYYYMMDD format
      final startOfThisWeek = DateHelper.getStartOfWeekFormatted();

      // Set callPlanWorkCheckListDate to start of this week
      await _storageService.saveString(_checkListDateKey, startOfThisWeek);

      // DO NOT clear callPlanWorkCheckListVisitedArray - it should persist across weeks and logins
      // Only initialize to empty array if it doesn't exist
      final existingArray = _storageService.getString(_visitedArrayKey);
      if (existingArray == null || existingArray.isEmpty) {
        await _storageService.saveString(_visitedArrayKey, '[]');
        _callPlanWorkCheckListVisitedArray = [];
        print(' CallPlanWorkCheckListService: Initialized empty visited array for week: $startOfThisWeek');
      } else {
        // Load existing array instead of clearing it
        await _loadVisitedArray();
        print(' CallPlanWorkCheckListService: Preserved existing visited array with ${_callPlanWorkCheckListVisitedArray.length} items for week: $startOfThisWeek');
      }

      print(' CallPlanWorkCheckListService: Checklist initialized for week: $startOfThisWeek');
    } catch (e) {
      print(' CallPlanWorkCheckListService: Error initializing checklist: $e');
    }
  }

  /// Reset call plan work checklist after changing state
  /// Equivalent to Alloy.Globals.resetCallPlanWorkCheckListAfterChangingState()
  Future<void> resetCallPlanWorkCheckListAfterChangingState() async {
    try {
      await initCallPlanWorkCheckList();
      _callPlanWorkCheckListVisitedArray = [];
      print(' CallPlanWorkCheckListService: Checklist reset after state change');
    } catch (e) {
      print(' CallPlanWorkCheckListService: Error resetting checklist: $e');
    }
  }

  /// Load visited array from SharedPreferences and assign to runtime variable
  Future<void> _loadVisitedArray() async {
    try {
      final visitedArrayJson = _storageService.getString(_visitedArrayKey);
      if (visitedArrayJson != null && visitedArrayJson.isNotEmpty) {
        // Parse JSON array
        final List<dynamic> parsed = jsonDecode(visitedArrayJson);
        _callPlanWorkCheckListVisitedArray = parsed.map((e) => e.toString()).toList();
        print(' CallPlanWorkCheckListService: Loaded ${_callPlanWorkCheckListVisitedArray.length} visited items');
      } else {
        // No saved array, use empty array
        _callPlanWorkCheckListVisitedArray = [];
        print(' CallPlanWorkCheckListService: No visited array found, using empty array');
      }
    } catch (e) {
      print(' CallPlanWorkCheckListService: Error loading visited array: $e');
      _callPlanWorkCheckListVisitedArray = [];
    }
  }

  /// Save visited array to SharedPreferences
  /// This can be called when the visited array is updated
  Future<void> saveVisitedArray() async {
    try {
      final visitedArrayJson = jsonEncode(_callPlanWorkCheckListVisitedArray);
      await _storageService.saveString(_visitedArrayKey, visitedArrayJson);
      print(' CallPlanWorkCheckListService: Saved ${_callPlanWorkCheckListVisitedArray.length} visited items');
    } catch (e) {
      print(' CallPlanWorkCheckListService: Error saving visited array: $e');
    }
  }
}
