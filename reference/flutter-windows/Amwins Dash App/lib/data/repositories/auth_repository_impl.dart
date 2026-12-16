import 'dart:convert';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/entities/user_entity.dart';
import '../../core/errors/failures.dart';
import '../../core/errors/exceptions.dart';
import '../../core/utils/date_helper.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/call_plan_work_checklist_service.dart';
import '../data_sources/remote/auth_remote_data_source.dart';
import '../data_sources/remote/call_plan_remote_data_source.dart';
import '../data_sources/local/auth_local_data_source.dart';
import '../models/login_request_model.dart';

/// Implementation of AuthRepository
class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteDataSource _remoteDataSource;
  final AuthLocalDataSource _localDataSource;
  final CallPlanRemoteDataSource _callPlanRemoteDataSource;
  final StorageService _storageService;
  final CallPlanWorkCheckListService _checkListService;

  AuthRepositoryImpl(
    this._remoteDataSource,
    this._localDataSource,
    this._callPlanRemoteDataSource,
    this._storageService,
    this._checkListService,
  );

  @override
  Future<Either<Failure, UserEntity>> login(
    String username,
    String password,
  ) async {
    try {
      print('🔑 AuthRepository: Attempting login for $username');
      final request = LoginRequestModel(username: username, password: password);

      final response = await _remoteDataSource.login(request);

      // Save user data as JSON string (equivalent to userAboutMe in original app)
      final userDataJson = jsonEncode(response.toJson());
      await _localDataSource.saveUserData(userDataJson);
      print('💾 AuthRepository: User data saved to local storage');

      // Save authentication status
      await _localDataSource.saveAuth(true);

      // Save username and password fields
      await _localDataSource.saveLoginUsername(username);
      await _localDataSource.savePassword(password);
      await _localDataSource.saveOsisUsername(username);
      await _localDataSource.saveUsername(username);

      // Save fullname if available
      if (response.user.fullName != null && response.user.fullName!.isNotEmpty) {
        await _localDataSource.saveFullname(response.user.fullName!);
      }

      // Save userID (using username as userID, same as original app)
      await _localDataSource.saveUserID(username);

      // Save token (using email as token for now since API doesn't return one)
      if (response.user.email.isNotEmpty) {
        await _localDataSource.saveToken(response.user.email);
        // Persist sender email for client-side mailto drafts
        await _storageService.saveUserEmail(response.user.email);
      }

      // TODO: Comment out mobile number check logic when provided
      // setTimeout(function(){
      //   Alloy.Globals.checkForRepMobileNumber();
      // }, 6000);

      // Get call plan work checklist (equivalent to Alloy.Globals.getCheckList())
      _checkListService.getCheckList().catchError((error) {
        print(' AuthRepository: Error in getCheckList: $error');
      });
      
      // Save call plan data after successful login (non-blocking, runs in background)
      saveRepCallPlanAsObject().catchError((error) {
        print(' AuthRepository: Error in background call plan fetch: $error');
      });

      // Convert to entity
      final user = UserEntity(
        fullName: response.user.fullName,
        email: response.user.email,
        currentCheckedInAgent: response.user.currentCheckedInAgent,
        currentCheckedInVisitId: response.user.currentCheckedInVisitId,
        lastCheckedOutAgent: response.user.lastCheckedOutAgent,
        securityTags: response.user.securityTags,
      );

      return Right(user);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return Left(ServerFailure('Unexpected error: $e'));
    }
  }

  /// Save call plan data to SharedPreferences
  /// Equivalent to Alloy.Globals.saveRepCallPlanAsObject() in Titanium
  /// Stores data in 'jsonOSISCallPlanWorkData' key
  Future<void> saveRepCallPlanAsObject() async {
    try {
      // Get username from SharedPreferences
      final username = _localDataSource.getUsername();
      if (username == null || username.isEmpty) {
        print(' AuthRepository: Cannot save call plan - username not found');
        await _storageService.saveString('jsonOSISCallPlanWorkData', 'ERROR');
        return;
      }

      // Calculate Monday and Friday of current week
      final startDate = DateHelper.getMondayOfWeekFormatted(); // Monday in YYYYMMDD format
      final endDate = DateHelper.getFridayOfWeekFormatted(); // Friday in YYYYMMDD format

      print(' AuthRepository: Fetching call plan for week: $startDate to $endDate');

      // Do not write "ERROR" before the network call: other code (e.g. summary check-in)
      // reads jsonOSISCallPlanWorkData and would treat mid-fetch state as "no plan".

      // Call OSIS API to get call plan
      final callPlanResponse = await _callPlanRemoteDataSource.fetchCallPlan(
        username: username,
        startDate: startDate,
        endDate: endDate,
        includeCancelledVisits: 'N',
      );

      // Check if response is empty (no results)
      // In the original code, if OSIS returns an empty array [], it stores "EMPTY"
      // The rawData will be an empty map or have empty lists
      final rawData = callPlanResponse.rawData;
      bool isEmpty = true;
      
      // Check if rawData has any non-empty lists
      rawData.forEach((key, value) {
        if (value is List && value.isNotEmpty) {
          isEmpty = false;
        }
      });

      if (isEmpty) {
        // No results - store "EMPTY" as per original Titanium code
        await _storageService.saveString('jsonOSISCallPlanWorkData', 'EMPTY');
        print(' AuthRepository: Call plan is empty for this week');
      } else {
        // Store the call plan object as JSON string
        final callPlanJson = jsonEncode(rawData);
        await _storageService.saveString('jsonOSISCallPlanWorkData', callPlanJson);
        print(' AuthRepository: Call plan data saved successfully');
        print(' AuthRepository: Call plan contains ${callPlanResponse.visits.length} visits');
      }
    } catch (e) {
      print(' AuthRepository: Error saving call plan: $e');
      await _storageService.saveString('jsonOSISCallPlanWorkData', 'ERROR');
    }
  }

  @override
  Future<Either<Failure, void>> logout() async {
    try {
      await _remoteDataSource.logout();
      await _localDataSource.clearUserData();
      print('🚪 AuthRepository: User logged out, data cleared');
      return const Right(null);
    } on ServerException catch (e) {
      return Left(ServerFailure(e.message, code: e.code));
    } on NetworkException catch (e) {
      return Left(NetworkFailure(e.message, code: e.code));
    } catch (e) {
      return Left(ServerFailure('Unexpected error: $e'));
    }
  }

  @override
  Future<bool> isAuthenticated() async {
    final userData = _localDataSource.getUserData();
    final isAuth = userData != null && userData.isNotEmpty;
    print('🔍 AuthRepository: isAuthenticated = $isAuth');
    return isAuth;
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
