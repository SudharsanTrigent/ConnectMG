import '../../core/errors/failures.dart';
import '../../data/repositories/visit_stats_repository_impl.dart';
import '../entities/visit_stats_entity.dart';
import '../repositories/visit_stats_repository.dart';

/// Get visit stats use case
class GetVisitStatsUseCase {
  final VisitStatsRepository _repository;

  GetVisitStatsUseCase(this._repository);

  Future<Either<Failure, VisitStatsEntity>> call({
    required String username,
    required String startDate,
    required String endDate,
  }) async {
    return await _repository.fetchVisitStats(
      username: username,
      startDate: startDate,
      endDate: endDate,
    );
  }
}
