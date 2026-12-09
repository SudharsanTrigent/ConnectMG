import 'package:intl/intl.dart';

/// A Mon–Fri work week that has call plan visits from the API.
class CallPlanWeekSummary {
  final DateTime weekStart;
  final DateTime weekEnd;

  const CallPlanWeekSummary({
    required this.weekStart,
    required this.weekEnd,
  });

  String get dateRangeLabel {
    final formatter = DateFormat('MMM d');
    return '${formatter.format(weekStart)} - ${formatter.format(weekEnd)}';
  }
}
