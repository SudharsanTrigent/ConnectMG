import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/login_request_model.dart';
import 'package:dash/data/models/login_response_model.dart';

/// Remote data source for authentication
abstract class AuthRemoteDataSource {
  Future<LoginResponseModel> login(LoginRequestModel request);

  Future<void> logout();
}

class AuthRemoteDataSourceImpl implements AuthRemoteDataSource {
  final NetworkService _networkService;

  AuthRemoteDataSourceImpl(this._networkService);

  @override
  Future<LoginResponseModel> login(LoginRequestModel request) async {
    final url = ApiEndpoints.marketingRepUrl;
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

    return LoginResponseModel.fromJson(response);
  }

  @override
  Future<void> logout() async {
    final url = ApiEndpoints.logoutUrl;
    print('URL: $url');
    
    await _networkService.post(
      url,
      headers: {'Content-Type': 'application/json'},
    );
  }
}
