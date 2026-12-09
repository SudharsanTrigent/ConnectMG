import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/rep_stats_response_model.dart';

/// Remote data source for rep stats
abstract class RepStatsRemoteDataSource {
  Future<RepStatsResponseModel> fetchRepStats({
    required String username,
    required String state,
    required String rptDate,
  });
}

class RepStatsRemoteDataSourceImpl implements RepStatsRemoteDataSource {
  final NetworkService _networkService;

  RepStatsRemoteDataSourceImpl(this._networkService);

  @override
  Future<RepStatsResponseModel> fetchRepStats({
    required String username,
    required String state,
    required String rptDate,
  }) async {
    final url = ApiEndpoints.reportsUrl;
    final payload = {
      'Report': 'Marketing',
      'Table': 'mobile_mktg_rep',
      'RptDate': rptDate,
      'State': state,
      'Rep': username,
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

    return RepStatsResponseModel.fromJson(response);
  }
}
