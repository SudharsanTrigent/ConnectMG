import 'package:dash/domain/repositories/agent_rep_search_repository.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/agent_rep_search_repository_impl.dart';
import '../entities/agent_search_entity.dart';

/// Search agents by name use case
class SearchAgentsByNameUseCase {
  final AgentRepSearchRepository _repository;

  SearchAgentsByNameUseCase(this._repository);

  Future<Either<Failure, AgentSearchEntity>> call({
    required String searchValue,
    required String fields,
    required String sortOrder,
    required String numAgents,
  }) async {
    return await _repository.searchByName(
      searchValue: searchValue,
      fields: fields,
      sortOrder: sortOrder,
      numAgents: numAgents,
    );
  }
}
