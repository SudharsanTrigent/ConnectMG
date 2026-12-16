import 'package:dash/core/utils/date_helper.dart';
import 'package:dash/presentation/view_models/home_view_model.dart';
import 'package:get_it/get_it.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'network_service.dart';
import 'storage_service.dart';
import 'navigation_service.dart';
import 'location_service.dart';
import 'user_data_service.dart';
import 'call_plan_work_checklist_service.dart';
import 'call_plan_helper_service.dart';
import 'sms_service.dart';
import 'email_service.dart';
import 'server_state_service.dart';
import 'agent_access_service.dart';
import '../../data/data_sources/remote/agent_search_remote_data_source.dart';
import '../../data/data_sources/remote/checkin_remote_data_source.dart';
import '../../data/data_sources/remote/agent_search/agent_search_remote_data_source.dart' as location_based;
import '../../data/data_sources/local/agent_search_local_data_source.dart';
import '../../data/data_sources/local/agent_access_local_data_source.dart';
import '../../data/data_sources/remote/auth_remote_data_source.dart';
import '../../data/data_sources/remote/call_plan_remote_data_source.dart';
import '../../data/data_sources/remote/rep_stats_remote_data_source.dart';
import '../../data/data_sources/remote/visit_stats_remote_data_source.dart';
import '../../data/data_sources/remote/agent_production_remote_data_source.dart';
import '../../data/data_sources/remote/agent_production_drilldown_remote_data_source.dart';
import '../../data/data_sources/remote/call_plan_build_remote_data_source.dart';
import '../../data/data_sources/local/auth_local_data_source.dart';
import '../../data/repositories/auth_repository_impl.dart';
import '../../data/repositories/agent_search_repository_impl.dart';
import '../../data/repositories/agent_rep_search_repository_impl.dart';
import '../../data/repositories/call_plan_repository_impl.dart';
import '../../data/repositories/rep_stats_repository_impl.dart';
import '../../data/repositories/visit_stats_repository_impl.dart';
import '../../data/repositories/agent_production_repository_impl.dart';
import '../../data/repositories/agent_production_drilldown_repository_impl.dart';
import '../../data/repositories/agent_update_repository_impl.dart';
import '../../data/repositories/call_plan_build_repository_impl.dart';
import '../../data/repositories/prospect_upload_repository_impl.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/repositories/agent_search_repository.dart';
import '../../domain/repositories/agent_rep_search_repository.dart';
import '../../domain/repositories/call_plan_repository.dart';
import '../../domain/repositories/rep_stats_repository.dart';
import '../../domain/repositories/visit_stats_repository.dart';
import '../../domain/repositories/agent_production_repository.dart';
import '../../domain/repositories/agent_production_drilldown_repository.dart';
import '../../domain/repositories/agent_update_repository.dart';
import '../../domain/repositories/prospect_upload_repository.dart';
import '../../domain/usecases/get_call_plan_usecase.dart';
import '../../domain/usecases/get_rep_stats_usecase.dart';
import '../../domain/usecases/get_visit_stats_usecase.dart';
import '../../domain/usecases/get_agent_production_usecase.dart';
import '../../domain/usecases/get_agent_production_drilldown_usecase.dart';
import '../../domain/repositories/call_plan_build_repository.dart';
import '../../domain/usecases/login_usecase.dart';
import '../../domain/usecases/search_agents_usecase.dart';
import '../../domain/usecases/search_agents_by_name_usecase.dart';
import '../../domain/usecases/verify_agent_number_usecase.dart';
import '../../domain/usecases/pick_and_parse_prospects_usecase.dart';
import '../../presentation/view_models/agent_search_view_model.dart';
import '../../presentation/view_models/call_plan_view_model.dart';
import '../../domain/usecases/create_call_plan_usecase.dart';
import '../../domain/usecases/update_call_plan_visits_usecase.dart';
import '../../domain/usecases/search_call_plan_build_usecase.dart';
import '../../presentation/view_models/call_plan_build_view_model.dart';
import '../../presentation/view_models/call_plan_screen_view_model.dart';
import '../../presentation/view_models/call_plan_tableview_view_model.dart';
import '../../presentation/view_models/call_plan_work_view_model.dart';
import '../../presentation/view_models/optimise_routes_view_model.dart';
import '../../presentation/view_models/login_view_model.dart';
import '../../presentation/view_models/notes_view_model.dart';
import '../../presentation/view_models/profile_view_model.dart';
import '../../presentation/view_models/summary_view_model.dart';
import '../../presentation/view_models/prospects_view_model.dart';
// import '../../presentation/view_models/home_view_model.dart';
// import '../../presentation/view_models/home_view_model.dart';

/// Dependency injection container
final getIt = GetIt.instance;

/// Setup dependency injection
Future<void> setupDependencyInjection() async {
  // Core Services
  getIt.registerLazySingleton(() => NavigationService());
  getIt.registerLazySingleton(() => NetworkService());
    
  // Storage (must be registered before LocationService) (must be registered before LocationService)
  final sharedPreferences = await SharedPreferences.getInstance();
  getIt.registerLazySingleton(() => StorageService(sharedPreferences));
  
  // Location Service (depends on StorageService)
  getIt.registerLazySingleton(() => LocationService(getIt()));
  
  // User Data Service (depends on StorageService)
  getIt.registerLazySingleton(() => UserDataService(getIt()));

  // Call Plan Work Checklist Service (depends on StorageService)
  getIt.registerLazySingleton(() => CallPlanWorkCheckListService(getIt()));

  // SMS Service (depends on NetworkService and StorageService)
  getIt.registerLazySingleton(() => SmsService(getIt(), getIt()));

  // Email Service (client-side mailto drafts; depends on UserDataService)
  getIt.registerLazySingleton(() => EmailService(getIt()));

  // Server State Service (depends on StorageService)
  getIt.registerLazySingleton(() => ServerStateService(getIt()));

  // Agent Access Service (depends on AgentSearchRemoteDataSource and ServerStateService)
  getIt.registerLazySingleton(() => AgentAccessService(
    getIt<AgentSearchRemoteDataSource>(),
    getIt<ServerStateService>(),
  ));

  // Utils
  getIt.registerLazySingleton(() => DateHelper());

  // Data Sources
  getIt.registerLazySingleton<AuthRemoteDataSource>(
    () => AuthRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<AuthLocalDataSource>(
    () => AuthLocalDataSourceImpl(getIt()),
  );
  // Register the remote data source for name-based agent search (used by AgentRepSearchRepository)
  getIt.registerLazySingleton<AgentSearchRemoteDataSource>(
    () => AgentSearchRemoteDataSourceImpl(getIt()),
  );
  // Register the remote data source for location-based agent search (used by AgentSearchRepository)
  getIt.registerLazySingleton<location_based.AgentSearchRemoteDataSource>(
    () => location_based.AgentSearchRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentSearchLocalDataSource>(
    () => AgentSearchLocalDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentAccessLocalDataSource>(
    () => AgentAccessLocalDataSourceImpl(getIt<AgentAccessService>()),
  );
  getIt.registerLazySingleton<CallPlanRemoteDataSource>(
    () => CallPlanRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<VisitStatsRemoteDataSource>(
    () => VisitStatsRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<RepStatsRemoteDataSource>(
    () => RepStatsRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentProductionRemoteDataSource>(
    () => AgentProductionRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentProductionDrilldownRemoteDataSource>(
    () => AgentProductionDrilldownRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<CallPlanBuildRemoteDataSource>(
    () => CallPlanBuildRemoteDataSourceImpl(getIt()),
  );
  getIt.registerLazySingleton<CheckInRemoteDataSource>(
    () => CheckInRemoteDataSourceImpl(getIt()),
  );

  // Services
  getIt.registerLazySingleton<CallPlanHelperService>(
    () => CallPlanHelperService(getIt()),
  );

  // Repositories
  getIt.registerLazySingleton<AuthRepository>(
    () => AuthRepositoryImpl(
      getIt<AuthRemoteDataSource>(),
      getIt<AuthLocalDataSource>(),
      getIt<CallPlanRemoteDataSource>(),
      getIt<StorageService>(),
      getIt<CallPlanWorkCheckListService>(),
    ),
  );
  getIt.registerLazySingleton<AgentSearchRepository>(
    () => AgentSearchRepositoryImpl(getIt<location_based.AgentSearchRemoteDataSource>(), getIt()),
  );
  getIt.registerLazySingleton<AgentRepSearchRepository>(
    () => AgentRepSearchRepositoryImpl(getIt<AgentSearchRemoteDataSource>()),
  );
  getIt.registerLazySingleton<CallPlanRepository>(
    () => CallPlanRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<VisitStatsRepository>(
    () => VisitStatsRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<RepStatsRepository>(
    () => RepStatsRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentProductionRepository>(
    () => AgentProductionRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentProductionDrilldownRepository>(
    () => AgentProductionDrilldownRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<AgentUpdateRepository>(
    () => AgentUpdateRepositoryImpl(getIt<AgentSearchRemoteDataSource>()),
  );
  getIt.registerLazySingleton<CallPlanBuildRepository>(
    () => CallPlanBuildRepositoryImpl(getIt()),
  );
  getIt.registerLazySingleton<ProspectUploadRepository>(
    () => ProspectUploadRepositoryImpl(),
  );

  // Use Cases
  getIt.registerLazySingleton(() => LoginUseCase(getIt()));
  getIt.registerLazySingleton(() => SearchAgentsUseCase(getIt()));
  getIt.registerLazySingleton(() => SearchAgentsByNameUseCase(getIt()));
  getIt.registerLazySingleton(() => VerifyAgentNumberUseCase(getIt()));
  getIt.registerLazySingleton(() => GetCallPlanUseCase(getIt()));
  getIt.registerLazySingleton(() => GetVisitStatsUseCase(getIt()));
  getIt.registerLazySingleton(() => GetRepStatsUseCase(getIt()));
  getIt.registerLazySingleton(() => GetAgentProductionUseCase(getIt()));
  getIt.registerLazySingleton(() => GetAgentProductionDrilldownUseCase(getIt()));
  getIt.registerLazySingleton(() => CreateCallPlanUseCase(getIt()));
  getIt.registerLazySingleton(() => UpdateCallPlanVisitsUseCase(getIt()));
  getIt.registerLazySingleton(() => SearchCallPlanBuildUseCase(getIt()));
  getIt.registerLazySingleton(() => PickAndParseProspectsUseCase(getIt()));

  // View Models - Using LazySingleton so MainLayout and screens share the same instances
  getIt.registerFactory(() => LoginViewModel(getIt()));
  getIt.registerLazySingleton(() => HomeViewModel(
    getIt<GetVisitStatsUseCase>(),
    getIt<GetRepStatsUseCase>(),
    getIt<LocationService>(),
    getIt<SearchAgentsUseCase>(),
    getIt<AgentSearchLocalDataSource>(),
    getIt<UserDataService>(),
    getIt<StorageService>(),
    getIt<DateHelper>()
  ));
  getIt.registerLazySingleton(() => AgentSearchViewModel(getIt(), getIt()));
  getIt.registerLazySingleton(() => CallPlanViewModel(getIt()));
  getIt.registerFactory(() => ProfileViewModel(
    getIt<StorageService>(),
    getIt<UserDataService>(),
  ));
  getIt.registerLazySingleton(() => SummaryViewModel(
    storageService: getIt<StorageService>(),
    remoteDataSource: getIt<AgentSearchRemoteDataSource>(),
    localDataSource: getIt<AgentAccessLocalDataSource>(),
    agentAccessService: getIt<AgentAccessService>(),
    agentProductionUseCase: getIt<GetAgentProductionUseCase>(),
    agentUpdateRepository: getIt<AgentUpdateRepository>(),
    datehelper: getIt<DateHelper>(),
    checkInRemoteDataSource: getIt<CheckInRemoteDataSource>(),
    callPlanHelperService: getIt<CallPlanHelperService>(),
    userDataService: getIt<UserDataService>(),
    authLocalDataSource: getIt<AuthLocalDataSource>(),
    agentProductionDrilldownUseCase: getIt<GetAgentProductionDrilldownUseCase>(),
  ));
  getIt.registerLazySingleton(() => NotesViewModel(
    getIt<AgentAccessLocalDataSource>(),
    getIt<UserDataService>(),
    getIt<StorageService>(),
    getIt<AgentSearchRemoteDataSource>(),
  ));
  getIt.registerFactory(
    () => CallPlanBuildViewModel(
      getIt<LocationService>(),
      getIt<NetworkService>(),
      getIt<StorageService>(),
      getIt<UserDataService>(),
      getIt<SearchCallPlanBuildUseCase>(),
    ),
  );
  getIt.registerLazySingleton(
    () => CallPlanScreenViewModel(
      getIt<GetCallPlanUseCase>(),
      getIt<UserDataService>(),
    ),
  );
  getIt.registerFactory(() => CallPlanTableViewModel(
    getIt<StorageService>(),
    getIt<LocationService>(),
    getIt<UserDataService>(),
    getIt<GetCallPlanUseCase>(),
    getIt<UpdateCallPlanVisitsUseCase>(),
    getIt<CreateCallPlanUseCase>(),
    getIt<AuthRepository>(),
  ));
  getIt.registerFactory(() => CallPlanWorkViewModel(
    getIt<StorageService>(),
    getIt<LocationService>(),
    getIt<UserDataService>(),
    getIt<GetCallPlanUseCase>(),
  ));
  getIt.registerFactory(() => OptimiseRoutesViewModel(
    getIt<StorageService>(),
    getIt<UserDataService>(),
    getIt<LocationService>(),
    getIt<CreateCallPlanUseCase>(),
    getIt<GetCallPlanUseCase>(),
    getIt<AuthRepository>(),
  ));
  getIt.registerFactory(() => ProspectsViewModel(
    getIt<PickAndParseProspectsUseCase>(),
    getIt<StorageService>(),
  ));
}
