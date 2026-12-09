import '../../domain/repositories/user_repository.dart';
import '../../domain/entities/user_entity.dart';
import '../../core/errors/failures.dart';

/// Implementation of UserRepository
class UserRepositoryImpl implements UserRepository {
  UserRepositoryImpl();

  @override
  Future<Either<Failure, UserEntity>> getCurrentUser() async {
    // TODO: Implement get current user from API
    throw UnimplementedError();
  }

  @override
  Future<Either<Failure, UserEntity>> updateUser(UserEntity user) async {
    // TODO: Implement update user
    throw UnimplementedError();
  }
}

/// Either type for error handling
abstract class Either<L, R> {
  const Either();
}

class Left<L, R> extends Either<L, R> {
  final L value;
  const Left(this.value);
}

class Right<L, R> extends Either<L, R> {
  final R value;
  const Right(this.value);
}
