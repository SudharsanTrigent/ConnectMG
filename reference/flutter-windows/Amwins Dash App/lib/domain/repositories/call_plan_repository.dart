import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_repository_impl.dart';
import '../entities/call_plan_entity.dart';

/// Call plan repository interface
abstract class CallPlanRepository {
  Future<Either<Failure, CallPlanEntity>> fetchCallPlan({
    required String username,
    required String startDate,
    required String endDate,
    required String includeCancelledVisits,
  });

  Future<Either<Failure, Map<String, dynamic>>> createCallPlan({
    required String username,
    required String callPlan,
  });

  Future<Either<Failure, Map<String, dynamic>>> updateVisits({
    required String username,
    required String visits,
  });
}
