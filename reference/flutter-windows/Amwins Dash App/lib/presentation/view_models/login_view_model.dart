import 'base_view_model.dart';
import '../../domain/usecases/login_usecase.dart';
import '../../domain/entities/user_entity.dart';
import '../../data/repositories/auth_repository_impl.dart';

/// Login view model
class LoginViewModel extends BaseViewModel {
  final LoginUseCase _loginUseCase;

  LoginViewModel(this._loginUseCase);

  UserEntity? _user;
  UserEntity? get user => _user;

  Future<bool> login({
    required String username,
    required String password,
  }) async {
    print(' LoginViewModel: Starting login for username: $username');
    setLoading(true);
    clearError();

    final result = await _loginUseCase.call(
      username: username,
      password: password,
    );

    setLoading(false);

    if (result is Right<dynamic, UserEntity>) {
      _user = (result as Right<dynamic, UserEntity>).value;
      print(' LoginViewModel: Login successful for user: ${_user?.email}');
      notifyListeners();
      return true;
    } else if (result is Left<dynamic, UserEntity>) {
      final errorMessage = (result as Left<dynamic, UserEntity>).value.message;
      print(' LoginViewModel: Login failed - $errorMessage');
      final cleanErrorMessage = _extractCleanErrorMessage(errorMessage);
      setError(cleanErrorMessage);
      return false;
    }

    print('⚠️ LoginViewModel: Unexpected result type');
    return false;
  }

  /// Extracts the clean, user-friendly error message from technical error strings
  /// Example: "Failed to perform POST Form request: AppException: INVALID - Password is incorrect. (Code: 401)"
  /// Returns: "Password is incorrect."
  String _extractCleanErrorMessage(String errorMessage) {
    // Remove "Failed to perform POST Form request: " prefix if present
    String cleaned = errorMessage;
    if (cleaned.contains('Failed to perform POST Form request: ')) {
      cleaned = cleaned.replaceFirst('Failed to perform POST Form request: ', '');
    }
    
    // Remove "AppException: " prefix if present
    if (cleaned.contains('AppException: ')) {
      cleaned = cleaned.replaceFirst('AppException: ', '');
    }
    
    // Extract message after "INVALID - " if present
    if (cleaned.contains('INVALID - ')) {
      cleaned = cleaned.split('INVALID - ').last;
    }
    
    // Remove "(Code: XXX)" pattern if present
    cleaned = cleaned.replaceAll(RegExp(r'\s*\(Code:\s*\d+\)\s*'), '');
    
    // Trim any extra whitespace
    cleaned = cleaned.trim();
    
    // If we still have a long technical message, try to extract the last meaningful part
    if (cleaned.contains(' - ')) {
      final parts = cleaned.split(' - ');
      if (parts.length > 1) {
        cleaned = parts.last;
      }
    }
    
    return cleaned.isEmpty ? errorMessage : cleaned;
  }
}
