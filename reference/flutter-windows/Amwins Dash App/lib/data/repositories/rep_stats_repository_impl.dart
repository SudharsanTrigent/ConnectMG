import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/rep_stats_remote_data_source.dart';
import 'package:dash/data/models/rep_stats_response_model.dart';
import 'package:dash/domain/entities/rep_stats_entity.dart';
import 'package:dash/domain/repositories/rep_stats_repository.dart';

/// Implementation of RepStatsRepository
class RepStatsRepositoryImpl implements RepStatsRepository {
  final RepStatsRemoteDataSource _remoteDataSource;

  RepStatsRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, RepStatsEntity>> fetchRepStats({
    required String username,
    required String state,
    required String rptDate,
  }) async {
    try {
      final RepStatsResponseModel response =
          await _remoteDataSource.fetchRepStats(
        username: username,
        state: state,
        rptDate: rptDate,
      );

      final entity = RepStatsEntity(
        rawData: response.rawData,
        data: response.data == null
            ? null
            : RepStatsDataEntity(
                agencyCount: response.data?.agencyCount,
                officeCount: response.data?.officeCount,
                wpYtd: response.data?.wpYtd,
                pifMtd: response.data?.pifMtd,
                pifMtdDeltaD: response.data?.pifMtdDeltaD,
                pifYtd: response.data?.pifYtd,
                pifYtdDeltaD: response.data?.pifYtdDeltaD,
                pifItd: response.data?.pifItd,
                pifItdDeltaD: response.data?.pifItdDeltaD,
                nbcMtd: response.data?.nbcMtd,
                nbcMtdDeltaD: response.data?.nbcMtdDeltaD,
                nbcYtd: response.data?.nbcYtd,
                nbcYtdDeltaD: response.data?.nbcYtdDeltaD,
                nbcItd: response.data?.nbcItd,
                nbcItdDeltaD: response.data?.nbcItdDeltaD,
                ilMtd: response.data?.ilMtd,
                epMtd: response.data?.epMtd,
                ilYtd: response.data?.ilYtd,
                epYtd: response.data?.epYtd,
                ilItd: response.data?.ilItd,
                epItd: response.data?.epItd,
                rqcMtd: response.data?.rqcMtd,
                rqcMtdDeltaD: response.data?.rqcMtdDeltaD,
                rqcYtd: response.data?.rqcYtd,
                rqcYtdDeltaD: response.data?.rqcYtdDeltaD,
                rqcItd: response.data?.rqcItd,
                rqcItdDeltaD: response.data?.rqcItdDeltaD,
                wpMtd: response.data?.wpMtd,
                wpMtdDeltaD: response.data?.wpMtdDeltaD,
                wpYtdDeltaD: response.data?.wpYtdDeltaD,
                wpItd: response.data?.wpItd,
                wpItdDeltaD: response.data?.wpItdDeltaD,
              ),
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
