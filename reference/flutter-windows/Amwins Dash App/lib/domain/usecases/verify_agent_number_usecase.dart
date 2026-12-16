import 'package:dash/data/repositories/agent_rep_search_repository_impl.dart';
import 'package:dash/domain/repositories/agent_rep_search_repository.dart';
import '../../core/errors/failures.dart';
import '../entities/agent_access_entity.dart';

/// Verify agent number use case
class VerifyAgentNumberUseCase {
  final AgentRepSearchRepository _repository;

  VerifyAgentNumberUseCase(this._repository);

  Future<Either<Failure, AgentAccessEntity>> call({
    required String agentNumber,
  }) async {
    return await _repository.verifyAgentNumber(
      agentNumber: agentNumber,
    );
  }
}
