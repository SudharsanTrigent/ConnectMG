// import 'package:dash/data/repositories/agent_rep_search_repository_impl.dart' as agent_repo;
import 'package:dash/domain/entities/agent_access_entity.dart';
import 'package:dash/domain/entities/agent_search_entity.dart';
import 'package:dash/domain/usecases/search_agents_by_name_usecase.dart';
import 'package:dash/domain/usecases/verify_agent_number_usecase.dart';
import 'package:dash/presentation/models/agent_search_item.dart';

import 'base_view_model.dart';

class AgentSearchViewModel extends BaseViewModel {
  final SearchAgentsByNameUseCase _searchByNameUseCase;
  final VerifyAgentNumberUseCase _verifyAgentNumberUseCase;

  AgentSearchViewModel(
    this._searchByNameUseCase,
    this._verifyAgentNumberUseCase,
  );

  List<AgentSearchItem> _results = [];
  List<AgentSearchItem> get results => _results;

  Future<List<AgentSearchItem>> searchByName(String query) async {
    setLoading(true);
    clearError();

    final result = await _searchByNameUseCase.call(
      searchValue: query,
      fields: 'agt_name::city',
      sortOrder: 'agent_status::agt_name',
      numAgents: '250',
    );

    setLoading(false);

    // Check if result is Right type
    if (result.runtimeType.toString().contains('Right')) {
      try {
        final entity = (result as dynamic).value as AgentSearchEntity;
        print('✅ AgentSearchViewModel: Received ${entity.agents.length} agents');
        _results = entity.agents
            .map(
              (agent) => AgentSearchItem(
                name: agent.name,
                address: agent.address,
                code: agent.code,
                city: agent.city,
                state: agent.state,
              ),
            )
            .toList();
        print('✅ AgentSearchViewModel: Mapped ${_results.length} results');
        clearError(); // Clear any previous errors
        notifyListeners();
        return _results;
      } catch (e) {
        print('❌ AgentSearchViewModel: Error extracting entity: $e');
        setError('Error processing search results: $e');
        _results = [];
        notifyListeners();
        return _results;
      }
    } else {
      // Handle error case
      try {
        final error = (result as dynamic).value;
        final errorMessage = error?.message ?? 'Unknown error occurred';
        print('❌ AgentSearchViewModel: Error - $errorMessage');
        setError(errorMessage);
        _results = [];
        notifyListeners();
        return _results;
      } catch (e) {
        print('❌ AgentSearchViewModel: Error extracting error: $e');
        setError('An error occurred during search');
        _results = [];
        notifyListeners();
        return _results;
      }
    }
  }

  Future<List<AgentSearchItem>> searchByNumber(String agentNumber) async {
    setLoading(true);
    clearError();

    final result = await _verifyAgentNumberUseCase.call(
      agentNumber: agentNumber,
    );

    setLoading(false);

    // Check if result is Right type
    if (result.runtimeType.toString().contains('Right')) {
      try {
        final entity = (result as dynamic).value as AgentAccessEntity;
        final agent = entity.agent;
        if (agent != null) {
          _results = [
            AgentSearchItem(
              name: agent.name,
              address: agent.address,
              code: agent.code,
              city: agent.city,
              state: agent.state,
            ),
          ];
          print('✅ AgentSearchViewModel: Found agent by number: ${agent.name}');
        } else {
          _results = [];
          print('⚠️ AgentSearchViewModel: Agent is null');
        }
        clearError(); // Clear any previous errors
        notifyListeners();
        return _results;
      } catch (e) {
        print('❌ AgentSearchViewModel: Error extracting entity: $e');
        setError('Error processing search results: $e');
        _results = [];
        notifyListeners();
        return _results;
      }
    } else {
      // Handle error case
      try {
        final error = (result as dynamic).value;
        final errorMessage = error?.message ?? 'Unknown error occurred';
        print('❌ AgentSearchViewModel: Error - $errorMessage');
        setError(errorMessage);
        _results = [];
        notifyListeners();
        return _results;
      } catch (e) {
        print('❌ AgentSearchViewModel: Error extracting error: $e');
        setError('An error occurred during search');
        _results = [];
        notifyListeners();
        return _results;
      }
    }
  }
}