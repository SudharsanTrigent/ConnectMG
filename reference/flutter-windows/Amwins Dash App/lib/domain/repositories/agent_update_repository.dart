import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/repositories/agent_update_repository_impl.dart';

/// Repository for updating agent data
abstract class AgentUpdateRepository {
  /// Update agent rater
  Future<Either<Failure, void>> updateAgentRater({
    required String agentNumber,
    required String raterValue,
  });

  /// Update agent email
  Future<Either<Failure, void>> updateAgentEmail({
    required String agentNumber,
    required String email,
  });

  /// Update agent phone
  Future<Either<Failure, void>> updateAgentPhone({
    required String agentNumber,
    required String area,
    required String nbr1,
    required String nbr2,
  });

  /// Update agent premium volume
  Future<Either<Failure, void>> updateAgentPremVolume({
    required String agentNumber,
    required String premVolume,
  });

  /// Update agent competitors
  Future<Either<Failure, void>> updateAgentCompetitors({
    required String agentNumber,
    required List<String> competitorIds, // List of competitor IDs
  });

  /// Update agent contact (single contact by index 1-5)
  Future<Either<Failure, void>> updateAgentContact({
    required String agentNumber,
    required int contactIndex, // 1-based index (1-5)
    required String name,
    required String title,
    required String email,
  });

  /// Delete agent contact (single contact by index 1-5)
  /// Deletes the contact by sending empty strings for all contact fields
  Future<Either<Failure, void>> deleteAgentContact({
    required String agentNumber,
    required int contactIndex, // 1-based index (1-5)
  });

  /// Update agent info (smart update - only sends changed fields)
  /// All parameters are optional - only changed fields will be sent
  Future<Either<Failure, void>> updateAgentInfo({
    required String agentNumber,
    String? email,
    String? phoneArea,
    String? phoneNbr1,
    String? phoneNbr2,
    String? premVolume,
    Map<String, String>? hours, // Map of hours fields to update (e.g., {'agent_mon_open_time': '9300000', ...})
  });
}
