import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/sms_request_model.dart';
import 'package:dash/data/models/sms_response_model.dart';

/// Remote data source for SMS
abstract class SmsRemoteDataSource {
  Future<SmsResponseModel> sendSms(SmsRequestModel request);
}

class SmsRemoteDataSourceImpl implements SmsRemoteDataSource {
  final NetworkService _networkService;

  SmsRemoteDataSourceImpl(this._networkService);

  @override
  Future<SmsResponseModel> sendSms(SmsRequestModel request) async {
    final response = await _networkService.post(
      ApiEndpoints.sms,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_CLICKATELL_API_KEY', // Update with actual API key
      },
      body: request.toJson(),
    );

    return SmsResponseModel.fromJson(response);
  }
}
