import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/visit_stats_response_model.dart';

/// Remote data source for visit stats
abstract class VisitStatsRemoteDataSource {
  Future<VisitStatsResponseModel> fetchVisitStats({
    required String username,
    required String startDate,
    required String endDate,
  });
}

class VisitStatsRemoteDataSourceImpl implements VisitStatsRemoteDataSource {
  final NetworkService _networkService;

  VisitStatsRemoteDataSourceImpl(this._networkService);

  @override
  Future<VisitStatsResponseModel> fetchVisitStats({
    required String username,
    required String startDate,
    required String endDate,
  }) async {
    final url = ApiEndpoints.callPlanUrl;
    final payload = {
      'username': username,
      'action': 'visitStats',
      'start_date': startDate,
      'end_date': endDate,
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

    return VisitStatsResponseModel.fromJson(response);
  }
}
