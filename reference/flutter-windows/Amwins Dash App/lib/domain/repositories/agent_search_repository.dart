import 'package:dash/data/repositories/auth_repository_impl.dart';
import '../entities/agent_search_result_entity.dart';
import '../../core/errors/failures.dart';
// import '../../data/repositories/agent_search_repository_impl.dart';

/// Agent search repository interface
abstract class AgentSearchRepository {
  Future<Either<Failure, AgentSearchResultEntity>> searchAgents({
    required double latitude,
    required double longitude,
    int numAgents,
    double radius,
    bool saveAsCheckout = false, // If true, saves to checkout agents storage
  });
}

