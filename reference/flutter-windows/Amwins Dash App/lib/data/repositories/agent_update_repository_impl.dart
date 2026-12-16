import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/agent_search_remote_data_source.dart';
import 'package:dash/domain/repositories/agent_update_repository.dart';

/// Implementation of AgentUpdateRepository
class AgentUpdateRepositoryImpl implements AgentUpdateRepository {
  final AgentSearchRemoteDataSource _remoteDataSource;

  AgentUpdateRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, void>> updateAgentRater({
    required String agentNumber,
    required String raterValue,
  }) async {
    try {
      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        agentComparativeRater: raterValue,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent rater: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentEmail({
    required String agentNumber,
    required String email,
  }) async {
    try {
      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        agentEmailAddr: email,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent email: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentPhone({
    required String agentNumber,
    required String area,
    required String nbr1,
    required String nbr2,
  }) async {
    try {
      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        agentPhArea: area,
        agentPhNbr1: nbr1,
        agentPhNbr2: nbr2,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent phone: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentPremVolume({
    required String agentNumber,
    required String premVolume,
  }) async {
    try {
      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        agentPremVolume: premVolume,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent premium volume: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentCompetitors({
    required String agentNumber,
    required List<String> competitorIds,
  }) async {
    try {
      // Convert list of competitor IDs to comma-separated string
      // If no competitors selected, send "0"
      // e.g., ["1", "2", "3"] -> "1,2,3" or [] -> "0"
      final competitorsString = competitorIds.isEmpty ? '0' : competitorIds.join(',');
      
      print('updateAgentCompetitors: Competitor IDs = $competitorIds');
      print('updateAgentCompetitors: Competitors string = "$competitorsString"');
      
      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        competitors: competitorsString,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent competitors: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentContact({
    required String agentNumber,
    required int contactIndex, // 1-based index (1-5)
    required String name,
    required String title,
    required String email,
  }) async {
    try {
      // Validate contact index (must be 1-5)
      if (contactIndex < 1 || contactIndex > 5) {
        return Left(ServerFailure('Contact index must be between 1 and 5'));
      }

      print('updateAgentContact: Updating contact $contactIndex');
      print('updateAgentContact: Name = "$name", Title = "$title", Email = "$email"');

      // Call updateAgentData with the appropriate contact fields based on contact index
      switch (contactIndex) {
        case 1:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName1: name,
            agentContactTitle1: title,
            agentContactEmail1: email,
          );
          break;
        case 2:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName2: name,
            agentContactTitle2: title,
            agentContactEmail2: email,
          );
          break;
        case 3:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName3: name,
            agentContactTitle3: title,
            agentContactEmail3: email,
          );
          break;
        case 4:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName4: name,
            agentContactTitle4: title,
            agentContactEmail4: email,
          );
          break;
        case 5:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName5: name,
            agentContactTitle5: title,
            agentContactEmail5: email,
          );
          break;
        default:
          return Left(ServerFailure('Invalid contact index: $contactIndex'));
      }

      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent contact: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> deleteAgentContact({
    required String agentNumber,
    required int contactIndex, // 1-based index (1-5)
  }) async {
    try {
      // Validate contact index (must be 1-5)
      if (contactIndex < 1 || contactIndex > 5) {
        return Left(ServerFailure('Contact index must be between 1 and 5'));
      }

      print('deleteAgentContact: Deleting contact $contactIndex for agent $agentNumber');

      // Delete contact by sending empty strings for all contact fields
      // This follows the API specification where empty strings delete the contact
      switch (contactIndex) {
        case 1:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName1: '',
            agentContactTitle1: '',
            agentContactEmail1: '',
          );
          break;
        case 2:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName2: '',
            agentContactTitle2: '',
            agentContactEmail2: '',
          );
          break;
        case 3:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName3: '',
            agentContactTitle3: '',
            agentContactEmail3: '',
          );
          break;
        case 4:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName4: '',
            agentContactTitle4: '',
            agentContactEmail4: '',
          );
          break;
        case 5:
          await _remoteDataSource.updateAgentData(
            agentNumber: agentNumber,
            agentContactName5: '',
            agentContactTitle5: '',
            agentContactEmail5: '',
          );
          break;
        default:
          return Left(ServerFailure('Invalid contact index: $contactIndex'));
      }

      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to delete agent contact: $e'));
    }
  }

  @override
  Future<Either<Failure, void>> updateAgentInfo({
    required String agentNumber,
    String? email,
    String? phoneArea,
    String? phoneNbr1,
    String? phoneNbr2,
    String? premVolume,
    Map<String, String>? hours,
  }) async {
    try {
      print('updateAgentInfo: Updating agent $agentNumber');
      print('updateAgentInfo: Email: ${email ?? "unchanged"}');
      print('updateAgentInfo: Phone Area: ${phoneArea ?? "unchanged"}, Nbr1: ${phoneNbr1 ?? "unchanged"}, Nbr2: ${phoneNbr2 ?? "unchanged"}');
      print('updateAgentInfo: Premium Volume: ${premVolume ?? "unchanged"}');
      if (hours != null) {
        print('updateAgentInfo: Hours: $hours');
      }

      await _remoteDataSource.updateAgentData(
        agentNumber: agentNumber,
        agentEmailAddr: email,
        agentPhArea: phoneArea,
        agentPhNbr1: phoneNbr1,
        agentPhNbr2: phoneNbr2,
        agentPremVolume: premVolume,
        hours: hours,
      );
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message));
    } catch (e) {
      return Left(ServerFailure('Failed to update agent info: $e'));
    }
  }
}



/// Either type for error handling
abstract class Either<L, R> {
  const Either();
  
  /// Fold method to handle both Left and Right cases
  T fold<T>(T Function(L left) onLeft, T Function(R right) onRight);
}

class Left<L, R> extends Either<L, R> {
  final L value;
  const Left(this.value);
  
  @override
  T fold<T>(T Function(L left) onLeft, T Function(R right) onRight) {
    return onLeft(value);
  }
}

class Right<L, R> extends Either<L, R> {
  final R value;
  const Right(this.value);
  
  @override
  T fold<T>(T Function(L left) onLeft, T Function(R right) onRight) {
    return onRight(value);
  }
}