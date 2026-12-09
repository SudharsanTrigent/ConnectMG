import '../repositories/auth_repository.dart';
import '../entities/user_entity.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/auth_repository_impl.dart';

/// Login use case
class LoginUseCase {
  final AuthRepository _repository;

  LoginUseCase(this._repository);

  Future<Either<Failure, UserEntity>> call({
    required String username,
    required String password,
  }) async {
    return await _repository.login(username, password);
  }
}
