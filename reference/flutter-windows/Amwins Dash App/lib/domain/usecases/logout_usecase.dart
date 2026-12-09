import '../repositories/auth_repository.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/auth_repository_impl.dart';

/// Logout use case
class LogoutUseCase {
  final AuthRepository _repository;

  LogoutUseCase(this._repository);

  Future<Either<Failure, void>> call() async {
    return await _repository.logout();
  }
}
