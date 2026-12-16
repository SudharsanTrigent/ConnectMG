import 'package:dash/data/repositories/agent_rep_search_repository_impl.dart';
import '../../core/errors/failures.dart';
import '../entities/agent_access_entity.dart';
import '../entities/agent_search_entity.dart';

/// Agent search repository interface
abstract class AgentRepSearchRepository {
  Future<Either<Failure, AgentSearchEntity>> searchByName({
    required String searchValue,
    required String fields,
    required String sortOrder,
    required String numAgents,
  });

  Future<Either<Failure, AgentAccessEntity>> verifyAgentNumber({
    required String agentNumber,
  });
}