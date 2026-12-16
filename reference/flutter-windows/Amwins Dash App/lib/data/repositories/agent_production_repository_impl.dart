import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/agent_production_remote_data_source.dart';
import 'package:dash/data/models/agent_production_response_model.dart';
import 'package:dash/domain/entities/agent_production_entity.dart';
import 'package:dash/domain/repositories/agent_production_repository.dart';

/// Implementation of AgentProductionRepository
class AgentProductionRepositoryImpl implements AgentProductionRepository {
  final AgentProductionRemoteDataSource _remoteDataSource;

  AgentProductionRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, AgentProductionEntity>> fetchAgentProduction({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    try {
      final AgentProductionResponseModel response =
          await _remoteDataSource.fetchAgentProduction(
        office: office,
        state: state,
        rptDate: rptDate,
      );

      final entity = AgentProductionEntity(
        rawData: response.rawData,
        data: response.data?.map((item) => AgentProductionDataEntity(
              wpMtd: item.wpMtd,
              pifMtd: item.pifMtd,
              nbcMtd: item.nbcMtd,
              rqcMtd: item.rqcMtd,
              ilMtd: item.ilMtd,
              epMtd: item.epMtd,
              wpMtdDeltaD: item.wpMtdDeltaD,
              pifMtdDeltaD: item.pifMtdDeltaD,
              nbcMtdDeltaD: item.nbcMtdDeltaD,
              rqcMtdDeltaD: item.rqcMtdDeltaD,
              wpYtd: item.wpYtd,
              nbcYtd: item.nbcYtd,
              rqcYtd: item.rqcYtd,
              ilYtd: item.ilYtd,
              epYtd: item.epYtd,
              wpYtdDeltaD: item.wpYtdDeltaD,
              nbcYtdDeltaD: item.nbcYtdDeltaD,
              rqcYtdDeltaD: item.rqcYtdDeltaD,
              wpItd: item.wpItd,
              nbcItd: item.nbcItd,
              rqcItd: item.rqcItd,
              ilItd: item.ilItd,
              epItd: item.epItd,
              wpItdDeltaD: item.wpItdDeltaD,
              nbcItdDeltaD: item.nbcItdDeltaD,
              rqcItdDeltaD: item.rqcItdDeltaD,
            )).toList(),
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
