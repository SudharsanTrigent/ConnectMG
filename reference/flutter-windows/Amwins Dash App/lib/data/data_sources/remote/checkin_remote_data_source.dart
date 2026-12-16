import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';

/// Remote data source for check-in operations
abstract class CheckInRemoteDataSource {
  Future<Map<String, dynamic>> checkIn({
    required String username,
    required String agentNumber,
    required String checkinDate,
    required String checkinTime,
    required String visitType,
    String? visitId,
  });

  Future<Map<String, dynamic>> getMarketingRepCheckStatus({
    required String username,
    required String password,
  });

  Future<Map<String, dynamic>> checkOut({
    required String username,
    required String agentNumber,
    required String visitId,
    required String checkoutDate,
    required String checkoutTime,
  });
}

class CheckInRemoteDataSourceImpl implements CheckInRemoteDataSource {
  final NetworkService _networkService;

  CheckInRemoteDataSourceImpl(this._networkService);

  @override
  Future<Map<String, dynamic>> checkIn({
    required String username,
    required String agentNumber,
    required String checkinDate,
    required String checkinTime,
    required String visitType,
    String? visitId,
  }) async {
    final body = <String, dynamic>{
      'username': username,
      'action': 'checkIn',
      'agent_number': agentNumber,
      'checkin_date': checkinDate,
      'checkin_time': checkinTime,
      'visit_type': visitType,
    };

    if (visitId != null && visitId.isNotEmpty) {
      body['visit_id'] = visitId;
    }

    final response = await _networkService.postForm(
      ApiEndpoints.callPlanUrl,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: body,
    );

    return response;
  }

  @override
  Future<Map<String, dynamic>> getMarketingRepCheckStatus({
    required String username,
    required String password,
  }) async {
    final url = ApiEndpoints.marketingRepUrl;
    final payload = {
      'username': username,
      'password': password,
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

    return response;
  }

  @override
  Future<Map<String, dynamic>> checkOut({
    required String username,
    required String agentNumber,
    required String visitId,
    required String checkoutDate,
    required String checkoutTime,
  }) async {
    final body = <String, dynamic>{
      'username': username,
      'action': 'checkOut',
      'agent_number': agentNumber,
      'visit_id': visitId,
      'checkout_date': checkoutDate,
      'checkout_time': checkoutTime,
    };

    final url = ApiEndpoints.callPlanUrl;
    print('URL: $url');
    print('Payload: $body');
    
    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: body,
    );

    return response;
  }
}
