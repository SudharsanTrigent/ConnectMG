import 'package:dash/core/services/storage_service.dart';

/// Local data source for authentication
abstract class AuthLocalDataSource {
  Future<void> saveToken(String token);
  String? getToken();
  Future<void> clearToken();
  Future<void> saveRememberMe(bool value);
  bool getRememberMe();
  Future<void> saveLoginUsername(String username);
  String? getLoginUsername();
  Future<void> savePassword(String password);
  String? getPassword();
  Future<void> saveUserData(String userData);
  String? getUserData();
  Future<void> clearUserData();
  // Additional fields for login data persistence
  Future<void> saveAuth(bool value);
  bool? getAuth();
  Future<void> saveOsisUsername(String username);
  String? getOsisUsername();
  Future<void> saveUsername(String username);
  String? getUsername();
  Future<void> saveFullname(String fullname);
  String? getFullname();
  Future<void> saveUserID(String userID);
  String? getUserID();
}

class AuthLocalDataSourceImpl implements AuthLocalDataSource {
  final StorageService _storageService;

  static const String _tokenKey = 'auth_token';
  static const String _rememberMeKey = 'remember_me';
  static const String _userDataKey = 'user_data';
  static const String _loginUsernameKey = 'login_username';
  static const String _passwordKey = 'password';
  static const String _authKey = 'auth';
  static const String _osisUsernameKey = 'osis_username';
  static const String _usernameKey = 'username';
  static const String _fullnameKey = 'fullname';
  static const String _userIDKey = 'userID';

  AuthLocalDataSourceImpl(this._storageService);

  @override
  Future<void> saveToken(String token) async {
    await _storageService.saveString(_tokenKey, token);
  }

  @override
  String? getToken() {
    return _storageService.getString(_tokenKey);
  }

  @override
  Future<void> clearToken() async {
    await _storageService.remove(_tokenKey);
  }

  @override
  Future<void> saveRememberMe(bool value) async {
    await _storageService.saveBool(_rememberMeKey, value);
  }

  @override
  bool getRememberMe() {
    return _storageService.getBool(_rememberMeKey) ?? false;
  }

  @override
  Future<void> saveLoginUsername(String username) async {
    await _storageService.saveString(_loginUsernameKey, username);
  }

  @override
  String? getLoginUsername() {
    return _storageService.getString(_loginUsernameKey);
  }

  @override
  Future<void> savePassword(String password) async {
    await _storageService.saveString(_passwordKey, password);
  }

  @override
  String? getPassword() {
    return _storageService.getString(_passwordKey);
  }

  @override
  Future<void> saveUserData(String userData) async {
    await _storageService.saveString(_userDataKey, userData);
  }

  @override
  String? getUserData() {
    return _storageService.getString(_userDataKey);
  }

  @override
  Future<void> clearUserData() async {
    await _storageService.remove(_userDataKey);
    await _storageService.remove(_loginUsernameKey);
    await _storageService.remove(_passwordKey);
    await _storageService.remove(_authKey);
    await _storageService.remove(_osisUsernameKey);
    await _storageService.remove(_usernameKey);
    await _storageService.remove(_fullnameKey);
    await _storageService.remove(_userIDKey);
    await clearToken();
  }

  @override
  Future<void> saveAuth(bool value) async {
    await _storageService.saveBool(_authKey, value);
  }

  @override
  bool? getAuth() {
    return _storageService.getBool(_authKey);
  }

  @override
  Future<void> saveOsisUsername(String username) async {
    await _storageService.saveString(_osisUsernameKey, username);
  }

  @override
  String? getOsisUsername() {
    return _storageService.getString(_osisUsernameKey);
  }

  @override
  Future<void> saveUsername(String username) async {
    await _storageService.saveString(_usernameKey, username);
  }

  @override
  String? getUsername() {
    return _storageService.getString(_usernameKey);
  }

  @override
  Future<void> saveFullname(String fullname) async {
    await _storageService.saveString(_fullnameKey, fullname);
  }

  @override
  String? getFullname() {
    return _storageService.getString(_fullnameKey);
  }

  @override
  Future<void> saveUserID(String userID) async {
    await _storageService.saveString(_userIDKey, userID);
  }

  @override
  String? getUserID() {
    return _storageService.getString(_userIDKey);
  }
}
