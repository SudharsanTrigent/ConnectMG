import '../repositories/auth_repository.dart';

/// Check authentication status use case
class CheckAuthStatusUseCase {
  final AuthRepository _repository;

  CheckAuthStatusUseCase(this._repository);

  Future<bool> call() async {
    return await _repository.isAuthenticated();
  }
}
