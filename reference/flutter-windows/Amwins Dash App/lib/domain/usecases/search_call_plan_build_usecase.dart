import '../../core/errors/failures.dart';
import '../../data/repositories/call_plan_build_repository_impl.dart';
import '../repositories/call_plan_build_repository.dart';

/// Call Plan Build agent search use case
class SearchCallPlanBuildUseCase {
  final CallPlanBuildRepository _repository;

  SearchCallPlanBuildUseCase(this._repository);

  Future<Either<Failure, Map<String, dynamic>>> call({
    required String location,
    required int numAgents,
    required int radius,
    String? marketRep,
    String? agentStatus,
  }) {
    return _repository.searchAgents(
      location: location,
      numAgents: numAgents,
      radius: radius,
      marketRep: marketRep,
      agentStatus: agentStatus,
    );
  }
}
