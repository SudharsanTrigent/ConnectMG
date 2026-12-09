import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/agent_production_response_model.dart';

/// Remote data source for agent production stats
abstract class AgentProductionRemoteDataSource {
  Future<AgentProductionResponseModel> fetchAgentProduction({
    required String office,
    required String state,
    required String rptDate,
  });
}

class AgentProductionRemoteDataSourceImpl implements AgentProductionRemoteDataSource {
  final NetworkService _networkService;

  AgentProductionRemoteDataSourceImpl(this._networkService);

  @override
  Future<AgentProductionResponseModel> fetchAgentProduction({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    final url = ApiEndpoints.reportsUrl;
    final payload = {
      'Report': 'Marketing',
      'Table': 'mobile_mktg_store',
      'RptDate': rptDate,
      'State': state,
      'Office': office,
    };
    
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

    return AgentProductionResponseModel.fromJson(response);
  }
}
