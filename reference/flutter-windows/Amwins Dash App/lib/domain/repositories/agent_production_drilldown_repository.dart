import 'package:dash/core/errors/failures.dart';
import 'package:dash/domain/entities/agent_production_drilldown_entity.dart';
import 'package:dash/data/repositories/agent_production_repository_impl.dart' as repo;

/// Repository interface for agent production drilldown data
abstract class AgentProductionDrilldownRepository {
  Future<repo.Either<Failure, AgentProductionDrilldownEntity>> fetchAgentProductionDrilldown({
    required String office,
    required String state,
    required String rptDate,
  });
}
