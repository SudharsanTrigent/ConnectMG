import 'package:dash/data/repositories/auth_repository_impl.dart';

import '../repositories/agent_search_repository.dart';
import '../entities/agent_search_result_entity.dart';
import '../../core/errors/failures.dart';
// import '../../data/repositories/agent_search_repository_impl.dart';

/// Search agents use case
class SearchAgentsUseCase {
  final AgentSearchRepository _repository;

  SearchAgentsUseCase(this._repository);

  Future<Either<Failure, AgentSearchResultEntity>> call({
    required double latitude,
    required double longitude,
    required int numAgents,
    required double radius,
    bool saveAsCheckout = false,
  }) async {
    return await _repository.searchAgents(
      latitude: latitude,
      longitude: longitude,
      numAgents: numAgents,
      radius: radius,
      saveAsCheckout: saveAsCheckout,
    );
  }
}

