import 'package:intl/intl.dart';

import '../../core/services/user_data_service.dart';
import '../../core/utils/date_helper.dart';
import '../../data/repositories/call_plan_repository_impl.dart' as call_repo;
import '../../domain/entities/call_plan_entity.dart';
import '../../domain/usecases/get_call_plan_usecase.dart';
import '../models/call_plan_week_summary.dart';
import 'base_view_model.dart';

class CallPlanScreenViewModel extends BaseViewModel {
  CallPlanScreenViewModel(
    this._getCallPlanUseCase,
    this._userDataService,
  );

  final GetCallPlanUseCase _getCallPlanUseCase;
  final UserDataService _userDataService;

  static final DateFormat _apiDateKeyParser = DateFormat('MM/dd/yyyy');

  /// Week offset from the current calendar week (Mon–Fri).
  int _weekOffset = 0;

  final Set<DateTime> _weeksWithCallPlan = {};

  void goPrevWeek() {
    _weekOffset -= 1;
    notifyListeners();
  }

  void goNextWeek() {
    _weekOffset += 1;
    notifyListeners();
  }

  String get dateRangeLabel {
    final monday = weekStart;
    final friday = weekEnd;
    final formatter = DateFormat('MMM d');
    return '${formatter.format(monday)} - ${formatter.format(friday)}';
  }

  DateTime get weekStart {
    final now = DateTime.now();
    return _mondayFor(now).add(Duration(days: 7 * _weekOffset));
  }

  DateTime get weekEnd => weekStart.add(const Duration(days: 4));

  /// True when the selected week has call plan / work-order data.
  bool get selectedWeekHasCallPlan => hasCallPlanForWeek(weekStart);

  bool get canCreate => !selectedWeekHasCallPlan;
  bool get canEdit => selectedWeekHasCallPlan;
  bool get showWork => selectedWeekHasCallPlan;

  /// Weeks from the current calendar week onward that have call plan visits.
  List<CallPlanWeekSummary> get existingCallPlans {
    final currentMonday = _mondayFor(DateTime.now());
    final summaries = _weeksWithCallPlan
        .where((monday) => !_mondayFor(monday).isBefore(currentMonday))
        .map(
          (monday) => CallPlanWeekSummary(
            weekStart: _mondayFor(monday),
            weekEnd: _mondayFor(monday).add(const Duration(days: 4)),
          ),
        )
        .toList();
    summaries.sort((a, b) => a.weekStart.compareTo(b.weekStart));
    return summaries;
  }

  bool hasCallPlanForWeek(DateTime monday) {
    return _weeksWithCallPlan.any(
      (stored) => _isSameDay(_mondayFor(stored), _mondayFor(monday)),
    );
  }

  /// Fetches call plans from the current week through the next two months.
  Future<void> loadCallPlans() async {
    final username = _userDataService.getLoginUsername();
    if (username == null || username.isEmpty) {
      setError('Username is missing');
      return;
    }

    setLoading(true);
    clearError();

    final now = DateTime.now();
    final startDate = DateHelper.getMondayOfWeekFormatted();
    final endDate = DateHelper.formatDateForApi(
      DateTime(now.year, now.month + 2, now.day),
    );

    final result = await _getCallPlanUseCase.call(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: 'N',
    );

    setLoading(false);

    if (result is call_repo.Right<dynamic, CallPlanEntity>) {
      final entity =
          (result as call_repo.Right<dynamic, CallPlanEntity>).value;
      _applyRawCallPlanData(entity.rawData);
      notifyListeners();
      return;
    }

    if (result is call_repo.Left<dynamic, CallPlanEntity>) {
      final error =
          (result as call_repo.Left<dynamic, CallPlanEntity>).value;
      setError(error.message);
    }

    _weeksWithCallPlan.clear();
    notifyListeners();
  }

  void _applyRawCallPlanData(Map<String, dynamic> rawData) {
    _weeksWithCallPlan.clear();
    rawData.forEach((key, value) {
      if (value is! List || value.isEmpty) return;
      final parsedDate = _parseDateKey(key);
      if (parsedDate == null) return;
      _weeksWithCallPlan.add(_mondayFor(parsedDate));
    });
  }

  DateTime? _parseDateKey(String key) {
    try {
      return _apiDateKeyParser.parse(key);
    } catch (_) {
      // fall through
    }
    if (key.length == 8) {
      try {
        final year = int.parse(key.substring(0, 4));
        final month = int.parse(key.substring(4, 6));
        final day = int.parse(key.substring(6, 8));
        return DateTime(year, month, day);
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  DateTime _mondayFor(DateTime date) {
    return DateTime(date.year, date.month, date.day)
        .subtract(Duration(days: date.weekday - DateTime.monday));
  }

  bool _isSameDay(DateTime a, DateTime b) {
    return a.year == b.year && a.month == b.month && a.day == b.day;
  }
}
