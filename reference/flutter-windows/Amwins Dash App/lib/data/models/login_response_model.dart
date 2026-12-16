import 'user_model.dart';

class LoginResponseModel {
  // The API doesn't return a token in the body, just the user details.
  // We assume the user object is the response itself.
  final UserModel user;

  LoginResponseModel({required this.user});

  /// From JSON
  factory LoginResponseModel.fromJson(Map<String, dynamic> json) {
    return LoginResponseModel(user: UserModel.fromJson(json));
  }

  /// To JSON
  Map<String, dynamic> toJson() {
    return user.toJson();
  }
}
