/// Login request model
class LoginRequestModel {
  final String username;
  final String password;

  LoginRequestModel({required this.username, required this.password});

  /// To JSON
  Map<String, dynamic> toJson() {
    return {'username': username, 'password': password};
  }
}
