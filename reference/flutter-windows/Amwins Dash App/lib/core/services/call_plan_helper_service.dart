import 'dart:convert';
import 'package:intl/intl.dart';
import '../services/storage_service.dart';
import '../utils/date_helper.dart';

/// Service to help with call plan operations
/// Equivalent to Alloy.Globals.func.getTodaysCallPlanVisitIDForAgent() in Titanium
class CallPlanHelperService {
  final StorageService _storageService;

  static const String _jsonOSISCallPlanWorkDataKey = 'jsonOSISCallPlanWorkData';

  CallPlanHelperService(this._storageService);

  /// Get today's call plan visit ID for a specific agent number
  /// Returns "000" if no visit is scheduled (equivalent to Titanium code)
  /// Returns the visit ID if found
  String getTodaysCallPlanVisitIDForAgent(String agentNumber) {
    try {
      final callPlanDataString = _storageService.getString(_jsonOSISCallPlanWorkDataKey);
      
      if (callPlanDataString == null || 
          callPlanDataString.isEmpty || 
          callPlanDataString == 'ERROR' || 
          callPlanDataString == 'EMPTY') {
        print(' CallPlanHelperService: No call plan data available');
        return '000';
      }

      // Parse the call plan data
      final callPlanData = jsonDecode(callPlanDataString) as Map<String, dynamic>;

      final today = DateHelper.getToday();
      final todayVisits = _visitsForCalendarDay(callPlanData, today);

      print(
        ' CallPlanHelperService: Looking for visit on ${DateHelper.formatDateForApi(today)} '
        'for agent $agentNumber',
      );

      if (todayVisits != null) {
        for (final visit in todayVisits) {
          if (visit is Map<String, dynamic>) {
            final visitAgentNumber = visit['AgentNumber']?.toString() ??
                visit['agent_number']?.toString() ?? '';
            final visitId = visit['VisitId']?.toString() ??
                           visit['visit_id']?.toString() ?? '';

            if (visitAgentNumber == agentNumber && visitId.isNotEmpty) {
              print(' CallPlanHelperService: Found visit ID $visitId for agent $agentNumber');
              return visitId;
            }
          }
        }
      }

      print(
        ' CallPlanHelperService: No visit found for agent $agentNumber on '
        '${DateHelper.formatDateForApi(today)}',
      );
      return '000';
    } catch (e) {
      print(' CallPlanHelperService: Error getting visit ID: $e');
      return '000';
    }
  }

  /// OSIS may key days as `YYYYMMDD`, `MM/dd/yyyy`, or `yyyy-MM-dd`.
  List<dynamic>? _visitsForCalendarDay(
    Map<String, dynamic> callPlanData,
    DateTime day,
  ) {
    final yyyymmdd = DateHelper.formatDateForApi(day);
    if (callPlanData.containsKey(yyyymmdd)) {
      final v = callPlanData[yyyymmdd];
      if (v is List) return v;
    }
    final slash = DateFormat('MM/dd/yyyy').format(day);
    if (callPlanData.containsKey(slash)) {
      final v = callPlanData[slash];
      if (v is List) return v;
    }
    final iso = DateFormat('yyyy-MM-dd').format(day);
    if (callPlanData.containsKey(iso)) {
      final v = callPlanData[iso];
      if (v is List) return v;
    }
    for (final entry in callPlanData.entries) {
      final parsed = _parseDateKeyToDate(entry.key);
      if (parsed != null &&
          parsed.year == day.year &&
          parsed.month == day.month &&
          parsed.day == day.day) {
        final v = entry.value;
        if (v is List) return v;
      }
    }
    return null;
  }

  DateTime? _parseDateKeyToDate(String key) {
    if (RegExp(r'^\d{8}$').hasMatch(key)) {
      try {
        final y = int.parse(key.substring(0, 4));
        final m = int.parse(key.substring(4, 6));
        final d = int.parse(key.substring(6, 8));
        return DateTime(y, m, d);
      } catch (_) {
        return null;
      }
    }
    try {
      return DateFormat('MM/dd/yyyy').parseStrict(key);
    } catch (_) {}
    try {
      return DateFormat('yyyy-MM-dd').parseStrict(key);
    } catch (_) {}
    return null;
  }
}
