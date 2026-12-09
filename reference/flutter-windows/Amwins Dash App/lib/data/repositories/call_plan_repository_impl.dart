import 'package:dash/core/errors/exceptions.dart';
import 'package:dash/core/errors/failures.dart';
import 'package:dash/data/data_sources/remote/call_plan_remote_data_source.dart';
import 'package:dash/domain/entities/call_plan_entity.dart';
import 'package:dash/domain/entities/call_plan_visit_entity.dart';
import 'package:dash/domain/repositories/call_plan_repository.dart';

/// Implementation of CallPlanRepository
class CallPlanRepositoryImpl implements CallPlanRepository {
  final CallPlanRemoteDataSource _remoteDataSource;

  CallPlanRepositoryImpl(this._remoteDataSource);

  @override
  Future<Either<Failure, CallPlanEntity>> fetchCallPlan({
    required String username,
    required String startDate,
    required String endDate,
    required String includeCancelledVisits,
  }) async {
    try {
      final response = await _remoteDataSource.fetchCallPlan(
        username: username,
        startDate: startDate,
        endDate: endDate,
        includeCancelledVisits: includeCancelledVisits,
      );

      final visits = response.visits
          .map(
            (visit) => CallPlanVisitEntity(
              agentName: visit.agentName,
              agentNumber: visit.agentNumber,
            ),
          )
          .toList();

      return Right(
        CallPlanEntity(visits: visits, rawData: response.rawData),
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
  Future<Either<Failure, Map<String, dynamic>>> createCallPlan({
    required String username,
    required String callPlan,
  }) async {
    try {
      final response = await _remoteDataSource.createCallPlan(
        username: username,
        callPlan: callPlan,
      );
      return Right(response);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return Left(ServerFailure('Unexpected error: $e'));
    }
  }

  @override
  Future<Either<Failure, Map<String, dynamic>>> updateVisits({
    required String username,
    required String visits,
  }) async {
    try {
      final response = await _remoteDataSource.updateVisits(
        username: username,
        visits: visits,
      );
      return Right(response);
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
