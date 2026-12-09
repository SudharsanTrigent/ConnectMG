import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_repository_impl.dart';
import '../repositories/call_plan_repository.dart';

/// Update call plan visits use case
class UpdateCallPlanVisitsUseCase {
  final CallPlanRepository _repository;

  UpdateCallPlanVisitsUseCase(this._repository);

  Future<Either<Failure, Map<String, dynamic>>> call({
    required String username,
    required String visits,
  }) {
    return _repository.updateVisits(
      username: username,
      visits: visits,
    );
  }
}
