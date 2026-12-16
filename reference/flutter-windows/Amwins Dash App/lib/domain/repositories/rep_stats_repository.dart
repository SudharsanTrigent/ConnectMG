import '../../core/errors/failures.dart';
import '../../data/repositories/rep_stats_repository_impl.dart';
import '../entities/rep_stats_entity.dart';

/// Rep stats repository interface
abstract class RepStatsRepository {
  Future<Either<Failure, RepStatsEntity>> fetchRepStats({
    required String username,
    required String state,
    required String rptDate,
  });
}
