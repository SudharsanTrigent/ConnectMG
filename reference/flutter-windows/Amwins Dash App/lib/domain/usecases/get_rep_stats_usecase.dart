import '../../core/errors/failures.dart';
import '../../data/repositories/rep_stats_repository_impl.dart';
import '../entities/rep_stats_entity.dart';
import '../repositories/rep_stats_repository.dart';

/// Get rep stats use case
class GetRepStatsUseCase {
  final RepStatsRepository _repository;

  GetRepStatsUseCase(this._repository);

  Future<Either<Failure, RepStatsEntity>> call({
    required String username,
    required String state,
    required String rptDate,
  }) async {
    return await _repository.fetchRepStats(
      username: username,
      state: state,
      rptDate: rptDate,
    );
  }
}
