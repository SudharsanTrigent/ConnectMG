import '../../domain/repositories/agent_search_repository.dart';
import '../../domain/entities/agent_search_result_entity.dart';
import '../../domain/entities/agent_entity.dart';
import '../../core/errors/failures.dart';
import '../../core/errors/exceptions.dart';
import '../data_sources/remote/agent_search/agent_search_remote_data_source.dart';
import '../data_sources/local/agent_search_local_data_source.dart';
import '../models/agent_search_request_model.dart';
import '../../data/repositories/auth_repository_impl.dart'; // For Either type

/// Implementation of AgentSearchRepository
class AgentSearchRepositoryImpl implements AgentSearchRepository {
  final AgentSearchRemoteDataSource _remoteDataSource;
  final AgentSearchLocalDataSource _localDataSource;

  AgentSearchRepositoryImpl(this._remoteDataSource, this._localDataSource);

  @override
  Future<Either<Failure, AgentSearchResultEntity>> searchAgents({
    required double latitude,
    required double longitude,
    int numAgents = 8,
    double radius = 1000,
    bool saveAsCheckout = false,
  }) async {
    try {
      print(' AgentSearchRepository: Searching for agents...');
      print(' Location - Lat: $latitude, Lng: $longitude');
      print(' Parameters - NumAgents: $numAgents, Radius: $radius, SaveAsCheckout: $saveAsCheckout');

      final request = AgentSearchRequestModel(
        latitude: latitude,
        longitude: longitude,
        numAgents: numAgents,
        radius: radius,
      );

      final response = await _remoteDataSource.searchAgents(request);
      print(' AgentSearchRepository: Received ${response.agents.length} agents from API');

      // Save to local storage (checkout or regular based on flag)
      if (saveAsCheckout) {
        await _localDataSource.saveCheckoutAgentSearchResults(response);
        print(' AgentSearchRepository: Checkout agent search results saved to local storage');
      } else {
        await _localDataSource.saveAgentSearchResults(response);
        print(' AgentSearchRepository: Agent search results saved to local storage');
      }

      // Convert models to entities
      final agents = response.agents.map((model) => AgentEntity(
            distance: model.distance,
            agentNumber: model.agentNumber,
            agentCurrentStatus: model.agentCurrentStatus,
            agentStatus: model.agentStatus,
            agentSuspCode: model.agentSuspCode,
            agentSuspDate: model.agentSuspDate,
            agentName1: model.agentName1,
            agentName2: model.agentName2,
            agentAddress1: model.agentAddress1,
            agentAddress2: model.agentAddress2,
            agentCity: model.agentCity,
            agentState: model.agentState,
            agentZip1: model.agentZip1,
            agentZip2: model.agentZip2,
            lat: model.lat,
            long: model.long,
            agentLocationLastUpdate: model.agentLocationLastUpdate,
            agentPhoneNumber: model.agentPhoneNumber,
            agentFax: model.agentFax,
            agentCheckinEnabled: model.agentCheckinEnabled,
            mktRepFullName: model.mktRepFullName,
            mktRepUsername: model.mktRepUsername,
            mktRepEmail: model.mktRepEmail,
          )).toList();

      final result = AgentSearchResultEntity(agents: agents);
      print(' AgentSearchRepository: Successfully converted to entities');
      return Right(result);
    } on ServerException catch (e) {
      print(' AgentSearchRepository: ServerException - ${e.message}');
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      print(' AgentSearchRepository: NetworkException - ${e.message}');
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      print(' AgentSearchRepository: Unexpected error - $e');
      return Left(ServerFailure('Unexpected error: $e'));
    }
  }
}

