import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/call_plan_response_model.dart';

/// Remote data source for call plan
abstract class CallPlanRemoteDataSource {
  Future<CallPlanResponseModel> fetchCallPlan({
    required String username,
    required String startDate,
    required String endDate,
    required String includeCancelledVisits,
  });

  Future<Map<String, dynamic>> createCallPlan({
    required String username,
    required String callPlan,
  });

  Future<Map<String, dynamic>> updateVisits({
    required String username,
    required String visits,
  });
}

class CallPlanRemoteDataSourceImpl implements CallPlanRemoteDataSource {
  final NetworkService _networkService;

  CallPlanRemoteDataSourceImpl(this._networkService);

  @override
  Future<CallPlanResponseModel> fetchCallPlan({
    required String username,
    required String startDate,
    required String endDate,
    required String includeCancelledVisits,
  }) async {
    final url = ApiEndpoints.callPlanUrl;
    final payload = {
      'username': username,
      'action': 'getCallPlan',
      'start_date': startDate,
      'end_date': endDate,
      'include_cancelled_visits': includeCancelledVisits,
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

    return CallPlanResponseModel.fromJson(response);
  }

  @override
  Future<Map<String, dynamic>> createCallPlan({
    required String username,
    required String callPlan,
  }) async {
    final url = ApiEndpoints.callPlanUrl;
    final payload = {
      'username': username,
      'action': 'createCallPlan',
      'call_plan': callPlan,
    };
    print('URL: $url');
    print('Payload: $payload');
    
    final result = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );
    
    return result;
  }

  @override
  Future<Map<String, dynamic>> updateVisits({
    required String username,
    required String visits,
  }) async {
    final url = ApiEndpoints.callPlanUrl;
    final payload = {
      'username': username,
      'action': 'updateVisits',
      'visits': visits,
    };
    print('URL: $url');
    print('Payload: $payload');
    
    final result = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );
    
    return result;
  }
}
