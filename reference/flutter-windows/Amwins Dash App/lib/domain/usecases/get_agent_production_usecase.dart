import '../../core/errors/failures.dart';
import '../../data/repositories/agent_production_repository_impl.dart';
import '../entities/agent_production_entity.dart';
import '../repositories/agent_production_repository.dart';

/// Get agent production use case
class GetAgentProductionUseCase {
  final AgentProductionRepository _repository;

  GetAgentProductionUseCase(this._repository);

  Future<Either<Failure, AgentProductionEntity>> call({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    return await _repository.fetchAgentProduction(
      office: office,
      state: state,
      rptDate: rptDate,
    );
  }
}
