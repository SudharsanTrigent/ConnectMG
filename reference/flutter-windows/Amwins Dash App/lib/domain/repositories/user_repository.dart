import '../entities/user_entity.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/user_repository_impl.dart';

/// User repository interface
abstract class UserRepository {
  Future<Either<Failure, UserEntity>> getCurrentUser();
  Future<Either<Failure, UserEntity>> updateUser(UserEntity user);
}
