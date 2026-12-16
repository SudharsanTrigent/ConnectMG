import 'package:dash/core/utils/date_helper.dart';
import 'package:dash/data/repositories/call_plan_repository_impl.dart' as call_repo;
import 'package:dash/domain/entities/call_plan_entity.dart';
import 'package:dash/domain/usecases/get_call_plan_usecase.dart';
import 'package:dash/presentation/models/call_plan_item.dart';

import 'base_view_model.dart';

class CallPlanViewModel extends BaseViewModel {
  final GetCallPlanUseCase _getCallPlanUseCase;

  CallPlanViewModel(this._getCallPlanUseCase);

  List<CallPlanItem> _items = [];
  List<CallPlanItem> get items => _items;

  bool _isOverlayVisible = false;
  String? _activeAnchor;

  bool get isOverlayVisible => _isOverlayVisible;
  String? get activeAnchor => _activeAnchor;

  void showOverlay({
    required List<CallPlanItem> visits,
    required String anchor,
  }) {
    _items = visits;
    _activeAnchor = anchor;
    _isOverlayVisible = true;
    notifyListeners();
  }

  void hideOverlay() {
    _isOverlayVisible = false;
    _activeAnchor = null;
    notifyListeners();
  }

  Future<List<CallPlanItem>> fetchWeeklyCallPlan({
    required String username,
  }) async {
    final startDate = DateHelper.getStartOfWeekFormatted();
    final endDate = DateHelper.getEndOfWeekFormatted();
    return _fetchCallPlan(
      username: username,
      startDate: startDate,
      endDate: endDate,
    );
  }

  Future<List<CallPlanItem>> fetchMonthlyCallPlan({
    required String username,
  }) async {
    final startDate = DateHelper.getStartOfMonthFormatted();
    final endDate = DateHelper.getEndOfMonthFormatted();
    return _fetchCallPlan(
      username: username,
      startDate: startDate,
      endDate: endDate,
    );
  }

  Future<List<CallPlanItem>> _fetchCallPlan({
    required String username,
    required String startDate,
    required String endDate,
  }) async {
    setLoading(true);
    clearError();

    final result = await _getCallPlanUseCase.call(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: 'N',
    );

    setLoading(false);

    if (result is call_repo.Right<dynamic, CallPlanEntity>) {
      final entity = (result as call_repo.Right<dynamic, CallPlanEntity>).value;
      _items = entity.visits
          .map(
            (visit) => CallPlanItem(
              agentName: visit.agentName,
              agentNumber: visit.agentNumber,
            ),
          )
          .toList();
      if (_items.isEmpty) {
        _items = [];
      }
      notifyListeners();
      return _items;
    } else if (result is call_repo.Left<dynamic, CallPlanEntity>) {
      final error = (result as call_repo.Left<dynamic, CallPlanEntity>).value;
      setError(error.message);
    }

    _items = [];
    notifyListeners();
    return _items;
  }
}
