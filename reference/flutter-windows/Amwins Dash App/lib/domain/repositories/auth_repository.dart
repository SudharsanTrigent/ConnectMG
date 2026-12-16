import '../entities/user_entity.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/auth_repository_impl.dart';

/// Auth repository interface
abstract class AuthRepository {
  Future<Either<Failure, UserEntity>> login(String username, String password);
  Future<Either<Failure, void>> logout();
  Future<bool> isAuthenticated();
  Future<void> saveRepCallPlanAsObject();
}
