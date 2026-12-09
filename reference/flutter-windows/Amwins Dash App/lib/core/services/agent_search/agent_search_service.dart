import 'dart:convert';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/services/agent_search/agent_search_data.dart';
import 'package:dash/data/models/agent_search_request_model.dart';
import 'package:dash/data/models/agent_search_response_model.dart';

/// Service for agent search operations
class AgentSearchService {
  final StorageService _storageService;
  final AgentSearchRemoteDataSource _agentSearchDataSource;
  
  static const String _lastClosestAgentKey = 'lastClosestAgent';

  AgentSearchService(this._storageService, this._agentSearchDataSource);

  /// Search for agents and save the result to SharedPreferences
  Future<AgentSearchResponseModel?> searchAndSaveAgents({
    required double latitude,
    required double longitude,
    int numAgents = 8,
    double radius = 0.155343,
    // double radius = 1000,
  }) async {
    try {
      print(' AgentSearchService: Searching for agents...');
      print(' Location - Lat: $latitude, Lng: $longitude');
      
      // Create request model
      final request = AgentSearchRequestModel(
        latitude: latitude,
        longitude: longitude,
        numAgents: numAgents,
        radius: radius,
      );
      
      // Call agent search API
      final response = await _agentSearchDataSource.searchAgents(request);
      
      // Save to SharedPreferences
      final responseJson = jsonEncode(response.toJson());
      await _storageService.saveString(_lastClosestAgentKey, responseJson);
      
      print(' AgentSearchService: Agent search successful!');
      print(' Found ${response.agents.length} agents');
      print(' Saved to SharedPreferences with key: $_lastClosestAgentKey');
      
      return response;
    } catch (e) {
      print(' AgentSearchService: Error searching agents: $e');
      return null;
    }
  }

  /// Get last closest agent search results from SharedPreferences
  AgentSearchResponseModel? getLastClosestAgents() {
    try {
      final responseJson = _storageService.getString(_lastClosestAgentKey);
      if (responseJson == null) {
        print(' AgentSearchService: No saved agent search results found');
        return null;
      }
      
      final jsonData = jsonDecode(responseJson) as Map<String, dynamic>;
      final response = AgentSearchResponseModel.fromJson(jsonData);
      
      print(' AgentSearchService: Loaded ${response.agents.length} agents from SharedPreferences');
      return response;
    } catch (e) {
      print(' AgentSearchService: Error loading saved agent search results: $e');
      return null;
    }
  }

  /// Clear saved agent search results
  Future<void> clearSavedAgents() async {
    try {
      await _storageService.remove(_lastClosestAgentKey);
      print(' AgentSearchService: Cleared saved agent search results');
    } catch (e) {
      print(' AgentSearchService: Error clearing saved agent search results: $e');
    }
  }
}

