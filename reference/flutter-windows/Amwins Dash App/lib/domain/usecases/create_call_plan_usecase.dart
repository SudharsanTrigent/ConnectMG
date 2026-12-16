import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_repository_impl.dart';
import '../repositories/call_plan_repository.dart';

/// Create Call Plan use case
class CreateCallPlanUseCase {
  final CallPlanRepository _repository;

  CreateCallPlanUseCase(this._repository);

  Future<Either<Failure, Map<String, dynamic>>> call({
    required String username,
    required String callPlan,
  }) {
    return _repository.createCallPlan(
      username: username,
      callPlan: callPlan,
    );
  }
}
