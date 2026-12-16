import 'dart:convert';
import '../../../core/services/storage_service.dart';
import '../../../core/errors/exceptions.dart';
import '../../models/agent_search_response_model.dart';

/// Local data source for agent search
abstract class AgentSearchLocalDataSource {
  Future<void> saveAgentSearchResults(AgentSearchResponseModel response);
  AgentSearchResponseModel? getLastAgentSearchResults();
  Future<void> clearAgentSearchResults();
  
  // Methods for checkout agents (1200m radius)
  Future<void> saveCheckoutAgentSearchResults(AgentSearchResponseModel response);
  AgentSearchResponseModel? getLastCheckoutAgentSearchResults();
  Future<void> clearCheckoutAgentSearchResults();
}

class AgentSearchLocalDataSourceImpl implements AgentSearchLocalDataSource {
  final StorageService _storageService;
  static const String _lastAgentSearchKey = 'lastClosestAgent';
  static const String _lastCheckoutAgentSearchKey = 'lastCheckOUTAgent';

  AgentSearchLocalDataSourceImpl(this._storageService);

  @override
  Future<void> saveAgentSearchResults(AgentSearchResponseModel response) async {
    try {
      final responseJson = jsonEncode(response.toJson());
      await _storageService.saveString(_lastAgentSearchKey, responseJson);
      print(' AgentSearchLocalDataSource: Saved agent search results');
    } catch (e) {
      print(' AgentSearchLocalDataSource: Error saving agent search results: $e');
      throw CacheException('Failed to save agent search results: $e');
    }
  }

  @override
  AgentSearchResponseModel? getLastAgentSearchResults() {
    try {
      final responseJson = _storageService.getString(_lastAgentSearchKey);
      if (responseJson == null) {
        print(' AgentSearchLocalDataSource: No saved agent search results found');
        return null;
      }

      final jsonData = jsonDecode(responseJson) as Map<String, dynamic>;
      final response = AgentSearchResponseModel.fromJson(jsonData);
      print(' AgentSearchLocalDataSource: Loaded ${response.agents.length} agents from storage');
      return response;
    } catch (e) {
      print(' AgentSearchLocalDataSource: Error loading agent search results: $e');
      throw CacheException('Failed to get agent search results: $e');
    }
  }

  @override
  Future<void> clearAgentSearchResults() async {
    try {
      await _storageService.remove(_lastAgentSearchKey);
      print(' AgentSearchLocalDataSource: Cleared agent search results');
    } catch (e) {
      print(' AgentSearchLocalDataSource: Error clearing agent search results: $e');
      throw CacheException('Failed to clear agent search results: $e');
    }
  }

  @override
  Future<void> saveCheckoutAgentSearchResults(AgentSearchResponseModel response) async {
    try {
      final responseJson = jsonEncode(response.toJson());
      await _storageService.saveString(_lastCheckoutAgentSearchKey, responseJson);
      print('AgentSearchLocalDataSource: Saved checkout agent search results');
    } catch (e) {
      print('AgentSearchLocalDataSource: Error saving checkout agent search results: $e');
      throw CacheException('Failed to save checkout agent search results: $e');
    }
  }

  @override
  AgentSearchResponseModel? getLastCheckoutAgentSearchResults() {
    try {
      final responseJson = _storageService.getString(_lastCheckoutAgentSearchKey);
      if (responseJson == null) {
        print('AgentSearchLocalDataSource: No saved checkout agent search results found');
        return null;
      }

      final jsonData = jsonDecode(responseJson) as Map<String, dynamic>;
      final response = AgentSearchResponseModel.fromJson(jsonData);
      print('AgentSearchLocalDataSource: Loaded ${response.agents.length} checkout agents from storage');
      return response;
    } catch (e) {
      print('AgentSearchLocalDataSource: Error loading checkout agent search results: $e');
      throw CacheException('Failed to get checkout agent search results: $e');
    }
  }

  @override
  Future<void> clearCheckoutAgentSearchResults() async {
    try {
      await _storageService.remove(_lastCheckoutAgentSearchKey);
      print('AgentSearchLocalDataSource: Cleared checkout agent search results');
    } catch (e) {
      print('AgentSearchLocalDataSource: Error clearing checkout agent search results: $e');
      throw CacheException('Failed to clear checkout agent search results: $e');
    }
  }
}

