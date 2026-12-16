import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_repository_impl.dart';
import '../entities/call_plan_entity.dart';
import '../repositories/call_plan_repository.dart';

/// Get call plan use case
class GetCallPlanUseCase {
  final CallPlanRepository _repository;

  GetCallPlanUseCase(this._repository);

  Future<Either<Failure, CallPlanEntity>> call({
    required String username,
    required String startDate,
    required String endDate,
    required String includeCancelledVisits,
  }) async {
    return await _repository.fetchCallPlan(
      username: username,
      startDate: startDate,
      endDate: endDate,
      includeCancelledVisits: includeCancelledVisits,
    );
  }
}
