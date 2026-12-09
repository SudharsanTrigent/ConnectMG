import '../../core/errors/failures.dart';
import '../../data/repositories/visit_stats_repository_impl.dart';
import '../entities/visit_stats_entity.dart';

/// Visit stats repository interface
abstract class VisitStatsRepository {
  Future<Either<Failure, VisitStatsEntity>> fetchVisitStats({
    required String username,
    required String startDate,
    required String endDate,
  });
}
