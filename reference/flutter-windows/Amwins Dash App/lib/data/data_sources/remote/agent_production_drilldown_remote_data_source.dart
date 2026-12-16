import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/agent_production_drilldown_response_model.dart';

/// Remote data source for agent production drilldown stats by Prefix
abstract class AgentProductionDrilldownRemoteDataSource {
  Future<AgentProductionDrilldownResponseModel> fetchAgentProductionDrilldown({
    required String office,
    required String state,
    required String rptDate,
  });
}

class AgentProductionDrilldownRemoteDataSourceImpl
    implements AgentProductionDrilldownRemoteDataSource {
  final NetworkService _networkService;

  AgentProductionDrilldownRemoteDataSourceImpl(this._networkService);

  @override
  Future<AgentProductionDrilldownResponseModel> fetchAgentProductionDrilldown({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    final url = ApiEndpoints.reportsUrl;
    final payload = {
      'Report': 'Marketing',
      'Table': 'mobile_mktg_prefix',
      'RptDate': rptDate,
      'State': state,
      'Office': office,
    };

    print('AgentProductionDrilldown: URL: $url');
    print('AgentProductionDrilldown: Payload: $payload');

    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );

    return AgentProductionDrilldownResponseModel.fromJson(response);
  }
}
