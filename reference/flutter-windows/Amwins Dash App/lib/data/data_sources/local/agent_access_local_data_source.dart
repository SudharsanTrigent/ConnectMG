import '../../../core/services/agent_access_service.dart';
import '../../../core/errors/exceptions.dart';

/// Local data source for agent access data
/// Now uses AgentAccessService (in-memory) instead of SharedPreferences
abstract class AgentAccessLocalDataSource {
  Map<String, dynamic>? getAgentAccessData();
}

class AgentAccessLocalDataSourceImpl implements AgentAccessLocalDataSource {
  final AgentAccessService _agentAccessService;

  AgentAccessLocalDataSourceImpl(this._agentAccessService);

  @override
  Map<String, dynamic>? getAgentAccessData() {
    try {
      final jsonData = _agentAccessService.getAgentAccessData();
      if (jsonData == null) {
        print('AgentAccessLocalDataSource: No agent access data found in cache');
        return null;
      }

      print('AgentAccessLocalDataSource: Loaded agent access data from service cache');
      return jsonData;
    } catch (e) {
      print('AgentAccessLocalDataSource: Error loading agent access data: $e');
      throw CacheException('Failed to get agent access data: $e');
    }
  }
}
