import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/agent_search_request_model.dart';
import 'package:dash/data/models/agent_search_response_model.dart';

/// Remote data source for agent search
abstract class AgentSearchRemoteDataSource {
  Future<AgentSearchResponseModel> searchAgents(AgentSearchRequestModel request);
}

class AgentSearchRemoteDataSourceImpl implements AgentSearchRemoteDataSource {
  final NetworkService _networkService;

  AgentSearchRemoteDataSourceImpl(this._networkService);

  @override
  Future<AgentSearchResponseModel> searchAgents(AgentSearchRequestModel request) async {
    final url = ApiEndpoints.agentSearchUrl;
    final payload = request.toJson();
    print('URL: $url');
    print('Payload: $payload');
    
    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );

    return AgentSearchResponseModel.fromJson(response);
  }
}

