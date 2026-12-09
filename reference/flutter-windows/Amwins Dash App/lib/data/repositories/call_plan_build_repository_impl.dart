import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/call_plan_build_remote_data_source.dart';
import 'package:dash/domain/repositories/call_plan_build_repository.dart';

/// Implementation of CallPlanBuildRepository
class CallPlanBuildRepositoryImpl implements CallPlanBuildRepository {
  final CallPlanBuildRemoteDataSource _remoteDataSource;

  CallPlanBuildRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, Map<String, dynamic>>> searchAgents({
    required String location,
    required int numAgents,
    required int radius,
    String? marketRep,
    String? agentStatus,
  }) async {
    try {
      final response = await _remoteDataSource.searchAgents(
        location: location,
        numAgents: numAgents,
        radius: radius,
        marketRep: marketRep,
        agentStatus: agentStatus,
      );
      return Right(response);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return Left(ServerFailure('Unexpected error: $e'));
    }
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
