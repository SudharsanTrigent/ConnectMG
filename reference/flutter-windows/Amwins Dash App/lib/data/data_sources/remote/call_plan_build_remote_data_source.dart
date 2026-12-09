import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';

/// Remote data source for Call Plan Build agent search
abstract class CallPlanBuildRemoteDataSource {
  Future<Map<String, dynamic>> searchAgents({
    required String location,
    required int numAgents,
    required int radius,
    String? marketRep,
    String? agentStatus,
  });
}

class CallPlanBuildRemoteDataSourceImpl implements CallPlanBuildRemoteDataSource {
  final NetworkService _networkService;

  CallPlanBuildRemoteDataSourceImpl(this._networkService);

  @override
  Future<Map<String, dynamic>> searchAgents({
    required String location,
    required int numAgents,
    required int radius,
    String? marketRep,
    String? agentStatus,
  }) async {
    final body = <String, dynamic>{
      'location': location,
      'num_agents': numAgents,
      'radius': radius,
    };

    if (marketRep != null && marketRep.isNotEmpty) {
      body['mkt_rep'] = marketRep;
    }
    if (agentStatus != null && agentStatus.isNotEmpty) {
      body['agent_current_status'] = agentStatus;
    }

    final url = ApiEndpoints.agentSearchUrl;
    print('URL: $url');
    print('Payload: $body');
    
    final result = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: body,
    );
    
    return result;
  }
}
