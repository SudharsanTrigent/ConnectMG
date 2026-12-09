import '../../core/errors/failures.dart';
import '../../data/repositories/agent_production_repository_impl.dart';
import '../entities/agent_production_entity.dart';

/// Agent production repository interface
abstract class AgentProductionRepository {
  Future<Either<Failure, AgentProductionEntity>> fetchAgentProduction({
    required String office,
    required String state,
    required String rptDate,
  });
}
