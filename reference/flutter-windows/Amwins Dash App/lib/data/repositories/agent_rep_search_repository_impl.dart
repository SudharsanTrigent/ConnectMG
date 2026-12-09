import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/agent_search_remote_data_source.dart';
import 'package:dash/domain/entities/agent_access_entity.dart';
import 'package:dash/domain/entities/agent_rep_entity.dart';
import 'package:dash/domain/entities/agent_search_entity.dart';
import 'package:dash/domain/repositories/agent_rep_search_repository.dart';

/// Implementation of AgentSearchRepository
class AgentRepSearchRepositoryImpl implements AgentRepSearchRepository {
  final AgentSearchRemoteDataSource _remoteDataSource;

  AgentRepSearchRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, AgentSearchEntity>> searchByName({
    required String searchValue,
    required String fields,
    required String sortOrder,
    required String numAgents,
  }) async {
    try {
      final response = await _remoteDataSource.searchByName(
        searchValue: searchValue,
        fields: fields,
        sortOrder: sortOrder,
        numAgents: numAgents,
      );

      print('📦 AgentRepSearchRepository: Received ${response.agents.length} agents from API');
      
      final agents = response.agents
          .map(
            (agent) => AgentRepEntity(
              name: agent.agentName1,
              address: agent.agentAddress1 ?? '',
              code: agent.agentNumber,
              city: agent.agentCity ?? '',
              state: agent.agentState ?? '',
            ),
          )
          .toList();

      print('✅ AgentRepSearchRepository: Mapped ${agents.length} agents to entities');
      print('📋 First agent: ${agents.isNotEmpty ? agents.first.name : "N/A"}');

      return Right(
        AgentSearchEntity(agents: agents, rawData: response.rawData),
      );
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return Left(ServerFailure('Unexpected error: $e'));
    }
  }

  @override
  Future<Either<Failure, AgentAccessEntity>> verifyAgentNumber({
    required String agentNumber,
  }) async {
    try {
      final response = await _remoteDataSource.verifyAgentNumber(
        agentNumber: agentNumber,
      );

      final agent = response.agent == null
          ? null
          : AgentRepEntity(
              name: response.agent!.name,
              address: response.agent!.address,
              code: response.agent!.code,
              city: response.agent!.city,
              state: response.agent!.state,
            );

      return Right(
        AgentAccessEntity(agent: agent, rawData: response.rawData),
      );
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