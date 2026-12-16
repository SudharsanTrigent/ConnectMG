import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/repositories/agent_production_repository_impl.dart' as repo;
import 'package:dash/domain/entities/agent_production_drilldown_entity.dart';
import 'package:dash/domain/repositories/agent_production_drilldown_repository.dart';

/// Use case for fetching agent production drilldown data
class GetAgentProductionDrilldownUseCase {
  final AgentProductionDrilldownRepository _repository;

  GetAgentProductionDrilldownUseCase(this._repository);

  Future<repo.Either<Failure, AgentProductionDrilldownEntity>> call({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    return await _repository.fetchAgentProductionDrilldown(
      office: office,
      state: state,
      rptDate: rptDate,
    );
  }
}
