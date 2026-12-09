import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_build_repository_impl.dart';

/// Call Plan Build repository interface
abstract class CallPlanBuildRepository {
  Future<Either<Failure, Map<String, dynamic>>> searchAgents({
    required String location,
    required int numAgents,
    required int radius,
    String? marketRep,
    String? agentStatus,
  });
}
