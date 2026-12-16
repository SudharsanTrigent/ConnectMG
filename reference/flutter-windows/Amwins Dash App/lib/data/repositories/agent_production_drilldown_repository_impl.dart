import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/agent_production_drilldown_remote_data_source.dart';
import 'package:dash/data/models/agent_production_drilldown_response_model.dart';
import 'package:dash/data/repositories/agent_production_repository_impl.dart' as repo;
import 'package:dash/domain/entities/agent_production_drilldown_entity.dart';
import 'package:dash/domain/repositories/agent_production_drilldown_repository.dart';

/// Implementation of AgentProductionDrilldownRepository
class AgentProductionDrilldownRepositoryImpl
    implements AgentProductionDrilldownRepository {
  final AgentProductionDrilldownRemoteDataSource _remoteDataSource;

  AgentProductionDrilldownRepositoryImpl(this._remoteDataSource);

  @override
  Future<repo.Either<Failure, AgentProductionDrilldownEntity>>
      fetchAgentProductionDrilldown({
    required String office,
    required String state,
    required String rptDate,
  }) async {
    try {
      final AgentProductionDrilldownResponseModel response =
          await _remoteDataSource.fetchAgentProductionDrilldown(
        office: office,
        state: state,
        rptDate: rptDate,
      );

      final entity = AgentProductionDrilldownEntity(
        rawData: response.rawData,
        data: response.data?.map((item) => AgentProductionDrilldownDataEntity(
              prefix: item.prefix,
              nbcMtd: item.nbcMtd,
              nbcYtd: item.nbcYtd,
              nbcItd: item.nbcItd,
              wpMtd: item.wpMtd,
              wpYtd: item.wpYtd,
              wpItd: item.wpItd,
              rqcMtd: item.rqcMtd,
              rqcYtd: item.rqcYtd,
              rqcItd: item.rqcItd,
              pifMtd: item.pifMtd,
            )).toList(),
      );

      return repo.Right(entity);
    } on ServerException catch (e) {
      return repo.Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return repo.Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return repo.Left(ServerFailure('Unexpected error: $e'));
    }
  }
}
