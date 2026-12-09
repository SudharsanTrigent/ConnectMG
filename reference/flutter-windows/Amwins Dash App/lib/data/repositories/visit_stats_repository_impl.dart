import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/visit_stats_remote_data_source.dart';
import 'package:dash/data/models/visit_stats_response_model.dart';
import 'package:dash/domain/entities/visit_stats_entity.dart';
import 'package:dash/domain/repositories/visit_stats_repository.dart';

/// Implementation of VisitStatsRepository
class VisitStatsRepositoryImpl implements VisitStatsRepository {
  final VisitStatsRemoteDataSource _remoteDataSource;

  VisitStatsRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, VisitStatsEntity>> fetchVisitStats({
    required String username,
    required String startDate,
    required String endDate,
  }) async {
    try {
      final VisitStatsResponseModel response =
          await _remoteDataSource.fetchVisitStats(
        username: username,
        startDate: startDate,
        endDate: endDate,
      );

      final entity = VisitStatsEntity(
        visitsCompleted: response.visitsCompleted,
        rawData: response.rawData,
      );

      return Right(entity);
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
