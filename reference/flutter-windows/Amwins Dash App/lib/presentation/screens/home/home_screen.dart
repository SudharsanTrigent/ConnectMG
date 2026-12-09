import 'package:dash/core/constants/app_assets.dart';
import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/call_plan_view_model.dart';
import 'package:dash/presentation/view_models/home_view_model.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:flutter/material.dart';
import 'package:window_manager/window_manager.dart';

import '../../widgets/agent_list_widget.dart';
import '../../widgets/common/custom_header.dart';
import '../../widgets/common/main_layout_tab_switcher.dart';
import '../../widgets/common/loading_indicator.dart';
import '../../widgets/common/goal_mini_card.dart';
import '../../widgets/common/kpi_card.dart';
import '../../widgets/common/osis_server_card.dart';
import '../../widgets/common/call_plan_overlay.dart';
import '../../widgets/performance_metrics_widget.dart';
import '../../widgets/map_modal_widget.dart';
// import '../../../core/services/dependency_injection.dart';
import '../../../core/constants/app_strings.dart';
// import '../../view_models/home_view_model.dart';

class HomeScreen extends StatefulWidget {
  final bool showHeader;
  
  const HomeScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late final HomeViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  late final CallPlanViewModel _callPlanViewModel;
  late final StorageService _storageService;
  int _selectedTabIndex = 0;
  final GlobalKey _chevronKey = GlobalKey();
  static const String _callPlanAnchorWeek = 'week';
  static const String _callPlanAnchorMonth = 'month';
  static const String _lastPlaceViewedIDKey = 'lastPlaceViewedID';
  static const String _defaultPlaceID = '999999:553f754e657a506396314020';

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<HomeViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _callPlanViewModel = getIt<CallPlanViewModel>();
    _storageService = getIt<StorageService>();
    _viewModel.addListener(_onViewModelChanged);
    _searchViewModel.addListener(_onViewModelChanged);
    _callPlanViewModel.addListener(_onViewModelChanged);
    _setupWindow();
    _initializeLastPlaceViewedID();
    
    // onScreenLoad() will handle initializeLocationAndSearchAgents() and loadAgentsFromLocalStorage()
    // Only initialize and load if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout will handle it via onScreenLoad()
    if (widget.showHeader) {
      // Delay onScreenLoad to avoid setState during build
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _viewModel.onScreenLoad();
        }
      });
    }
    // Note: When used in MainLayout (showHeader: false), MainLayout._loadScreenForTab() will call onScreenLoad()
  }

  /// Initialize lastPlaceViewedID in SharedPreferences if it doesn't exist
  // Future<void> _initializeLastPlaceViewedID() async {
  //   try {
  //     final existingID = _storageService.getString(_lastPlaceViewedIDKey);
  //     if (existingID == null || existingID.isEmpty) {
  //       // Set default value if key doesn't exist
  //       await _storageService.saveString(_lastPlaceViewedIDKey, _defaultPlaceID);
  //       print(' HomeScreen: Set default lastPlaceViewedID: $_defaultPlaceID');
  //     } else {
  //       print(' HomeScreen: Found existing lastPlaceViewedID: $existingID (NOT overwriting)');
  //     }
    //   } catch (e) {
    //     print(' HomeScreen: Error initializing lastPlaceViewedID: $e');
    //   }
    // }

  /// Initialize lastPlaceViewedID in SharedPreferences if it doesn't exist
  Future<void> _initializeLastPlaceViewedID() async {
    try {
      final existingID = _storageService.getString(_lastPlaceViewedIDKey);
      if (existingID == null || existingID.isEmpty) {
        // Set default value if key doesn't exist
        await _storageService.saveString(_lastPlaceViewedIDKey, _defaultPlaceID);
        print(' HomeScreen: Set default lastPlaceViewedID: $_defaultPlaceID');
      } else {
        print(' HomeScreen: Found existing lastPlaceViewedID: $existingID');
      }
    } catch (e) {
      print('⚠️ HomeScreen: Error initializing lastPlaceViewedID: $e');
    }
  }

  void _onViewModelChanged() {
    setState(() {});
  }

  Future<void> _setupWindow() async {
    await windowManager.setMaximizable(true);
  }

  @override
  void dispose() {
    _viewModel.removeListener(_onViewModelChanged);
    _searchViewModel.removeListener(_onViewModelChanged);
    _callPlanViewModel.removeListener(_onViewModelChanged);
    // Only dispose if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout manages the lifecycle
    if (widget.showHeader) {
      _viewModel.dispose();
    }
    super.dispose();
  }

  Future<void> _handleCallPlanTap({
    required BuildContext context,
    required bool isWeekly,
  }) async {
    final visits = isWeekly
        ? await _callPlanViewModel.fetchWeeklyCallPlan(
            username: _viewModel.username,
          )
        : await _callPlanViewModel.fetchMonthlyCallPlan(
            username: _viewModel.username,
          );

    if (!mounted) return;
    _callPlanViewModel.showOverlay(
      visits: visits,
      anchor: isWeekly ? _callPlanAnchorWeek : _callPlanAnchorMonth,
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.showHeader) {
      // Return just the body when used in MainLayout
      return buildBody();
    }
    
    return Scaffold(
      backgroundColor: AppColors.background,
      body: ListenableBuilder(
        listenable: _viewModel,
        builder: (context, child) {
          return Stack(
        children: [
          Column(
                children: [
                  // HEADER
                  CustomHeader(
                    selectedTabIndex: _selectedTabIndex,
                    onTabSelected: (index) {
                      if (index == 1) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
                      } else if (index == 2) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
                      } else if (index == 3) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.summary);
                      } else {
                        setState(() => _selectedTabIndex = index);
                      } 
                    },
                    searchViewModel: _searchViewModel,
              ),
                  // BODY
                  Expanded(
                    child: Padding(
                    padding: AppDimensions.padding16(context),
                      child: _selectedTabIndex == 0
                          ? _buildDashboard()
                          : _buildPlaceholder(),
                    ),
              ),
            ],
          ),
          // if (_searchViewModel.isLoading)
          //   Positioned.fill(
          //     child: Container(
          //       color: AppColors.black.withValues(alpha: 0.35),
          //       child:
          //           const LoadingIndicator(message: 'Searching for Producer...'),
          //     ),
          //   ),
          if (_callPlanViewModel.isLoading)
            Positioned.fill(
              child: Container(
                color: AppColors.black.withValues(alpha: 0.35),
                child: const LoadingIndicator(message: 'Loading call plan...'),
              ),
                ),
            ],
          );
        },
      ),
    );
  }

  /// Build just the body content (without header) - used by MainLayout
  Widget buildBody() {
    return ListenableBuilder(
      listenable: _viewModel,
      builder: (context, child) {
        return Padding(
          padding: AppDimensions.padding16(context),
          child: _buildDashboard(),
        );
      },
    );
  }

  Widget _buildDashboard() {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: AppDimensions.width300(context),
          child: Column(
            children: [
              Expanded(
                child: AgentListCard(
                  title: AppStrings.agentsNearMe,
                  icon: Icons.location_on,
                  agents: _viewModel.nearbyAgents,
                  chevronKey: _chevronKey,
                  onRefreshTap: () => _viewModel.refreshNearbyAgentsManually(),
                  onChevronTap: () => _showMapModal(context),
                  onAgentTap: (agent) => _showAgentToast(context, agent),
                  isLoading: _viewModel.isLoadingNearbyAgents,
                ),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: AgentListCard(
                  title: AppStrings.recentlyViewed,
                  icon: Icons.visibility,
                  agents: _viewModel.getRecentlyViewedAgents(),
                  onAgentTap: (agent) => _showAgentToast(context, agent),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(width: 16),

        Expanded(
          child: Column(
            children: [
              // KPI ROW (NOW AFTER LEFT LIST)
              Row(
                children: [
                  Expanded(
                    child: KpiCard(
                      iconAsset: AppAssets.agenciesIcon,
                      value: _viewModel.agencyCount,
                      label: 'Agencies',
                      gradient: const [AppColors.gradientBlueStart, AppColors.gradientBlueEnd],
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: KpiCard(
                      iconAsset: AppAssets.officesIcon,
                      iconScale: 1.25,
                      value: _viewModel.officeCount,
                      label: 'Offices',
                      gradient: const [AppColors.gradientBlueStart, AppColors.gradientBlueEnd],
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: KpiCard(
                      iconAsset: AppAssets.premiumVolumeHomeIcon,
                      value: _viewModel.premiumVolume,
                      label: 'Premium Volume',
                      gradient: const [AppColors.gradientBlueStart, AppColors.gradientBlueEnd],
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // MAIN LOWER CONTENT
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // CENTER METRICS
                    Expanded(
                      child: PerformanceMetricsCard(
                        monthlyNewBusinessApp: _viewModel.monthlyNewBusinessApp,
                        monthlyRequests: _viewModel.monthlyRequests,
                        monthlyWrittenPremium: _viewModel.monthlyWrittenPremium,
                        monthlyInforcePolicy: _viewModel.monthlyInforcePolicy,
                        monthlyLossRatio: _viewModel.monthlyLossRatio,
                        monthlyPenetration: _viewModel.monthlyPenetration,
                        monthlyNewBusinessAppColor: _viewModel.monthlyNewBusinessAppColor,
                        monthlyRequestsColor: _viewModel.monthlyRequestsColor,
                        monthlyWrittenPremiumColor: _viewModel.monthlyWrittenPremiumColor,
                        monthlyInforcePolicyColor: _viewModel.monthlyInforcePolicyColor,
                        monthlyLossRatioColor: _viewModel.monthlyLossRatioColor,
                        monthlyPenetrationColor: _viewModel.monthlyPenetrationColor,
                        ytdNewBusinessApp: _viewModel.ytdNewBusinessApp,
                        ytdRequests: _viewModel.ytdRequests,
                        ytdWrittenPremium: _viewModel.ytdWrittenPremium,
                        ytdInforcePolicy: _viewModel.ytdInforcePolicy,
                        ytdLossRatio: _viewModel.ytdLossRatio,
                        ytdPenetration: _viewModel.ytdPenetration,
                        ytdNewBusinessAppColor: _viewModel.ytdNewBusinessAppColor,
                        ytdRequestsColor: _viewModel.ytdRequestsColor,
                        ytdWrittenPremiumColor: _viewModel.ytdWrittenPremiumColor,
                        ytdInforcePolicyColor: _viewModel.ytdInforcePolicyColor,
                        ytdLossRatioColor: _viewModel.ytdLossRatioColor,
                        ytdPenetrationColor: _viewModel.ytdPenetrationColor,
                        itdNewBusinessApp: _viewModel.itdNewBusinessApp,
                        itdRequests: _viewModel.itdRequests,
                        itdWrittenPremium: _viewModel.itdWrittenPremium,
                        itdInforcePolicy: _viewModel.itdInforcePolicy,
                        itdLossRatio: _viewModel.itdLossRatio,
                        itdPenetration: _viewModel.itdPenetration,
                        itdNewBusinessAppColor: _viewModel.itdNewBusinessAppColor,
                        itdRequestsColor: _viewModel.itdRequestsColor,
                        itdWrittenPremiumColor: _viewModel.itdWrittenPremiumColor,
                        itdInforcePolicyColor: _viewModel.itdInforcePolicyColor,
                        itdLossRatioColor: _viewModel.itdLossRatioColor,
                        itdPenetrationColor: _viewModel.itdPenetrationColor,
                        reportDate: _viewModel.reportDate,
                        metricsCardButtonMethod: () =>
                        //     _viewModel.showImplementationComingSoonToast(context),
                        // screenType: 'home',
                            Navigator.of(context).pushReplacementNamed(
                              RouteNames.callPlan,
                            ),
                      ),
                    ),

                    const SizedBox(width: 16),

                    // RIGHT GOALS
                    SizedBox(
                    width: AppDimensions.width300(context),
                      child: Container(
                        padding: AppDimensions.padding16(context),
                        decoration: BoxDecoration(
                          color: AppColors.white,
                          borderRadius: BorderRadius.circular(
                            AppDimensions.radius12(context),
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.black.withValues(alpha: 0.06),
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Goals',
                              style: TextStyle(
                                fontSize: AppDimensions.fontSize16(context),
                                fontWeight: FontWeight.w600,
                                color: AppColors.textBlack87,
                              ),
                            ),
                            const SizedBox(height: 14),

                            CallPlanOverlay(
                              isVisible: _callPlanViewModel.isOverlayVisible &&
                                  _callPlanViewModel.activeAnchor ==
                                      _callPlanAnchorWeek,
                              visits: _callPlanViewModel.items,
                              onDismiss: _callPlanViewModel.hideOverlay,
                              child: GoalMiniCard(
                                description: 'Visits this Week',
                                badgeText: 'This Week',
                                value: '${_viewModel.checkinWeekCount}',
                                current: _viewModel.checkinWeekCount,
                                total: 30,
                                color: AppColors.green,
                                iconAsset: AppAssets.goalsThisWeekIcon,
                                onTap: () => _handleCallPlanTap(
                                  context: context,
                                  isWeekly: true,
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            CallPlanOverlay(
                              isVisible: _callPlanViewModel.isOverlayVisible &&
                                  _callPlanViewModel.activeAnchor ==
                                      _callPlanAnchorMonth,
                              visits: _callPlanViewModel.items,
                              onDismiss: _callPlanViewModel.hideOverlay,
                              child: GoalMiniCard(
                                description: 'Visits this Month',
                                badgeText: 'This Month',
                                value: '${_viewModel.checkinMonthCount}',
                                current: _viewModel.checkinMonthCount,
                                total: 130,
                                color: AppColors.primary,
                                iconAsset: AppAssets.goalsThisMonthIcon,
                                onTap: () => _handleCallPlanTap(
                                  context: context,
                                  isWeekly: false,
                                ),
                              ),
                            ),
                            const Spacer(),
                            OSISServerCard(
                              onSegmentChange: (index) {
                                // Allow switching to both TX (0) and FL (1)
                                return true;
                              },
                              onServerSwitched: () async {
                                // Refresh home screen data when server switches
                                print('HomeScreen: Server switched, refreshing data...');
                                await _viewModel.refreshOnServerSwitch();
                              },
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPlaceholder() {
    return Center(
      child: Text(
        'Tab Content Coming Soon',
        style: TextStyle(fontSize: AppDimensions.fontSize22(context)),
      ),
    );
  }


  void _showMapModal(BuildContext context) {
    MapModalWidget.show(
      context: context,
      apiKey: 'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8',
      chevronKey: _chevronKey,
      // Location will be automatically fetched from current position
    );
  }

  void _showAgentToast(BuildContext context, AgentItem agent) async {
    print('HomeScreen: Agent tapped: ${agent.name} (${agent.id})');
    
    try {
      // Extract agent number (remove # prefix if present)
      String agentNumber = agent.id;
      if (agentNumber.startsWith('#')) {
        agentNumber = agentNumber.substring(1);
      }
      
      // Update lastPlaceViewedID with agent number
      // Format: agentNumber:XXXXXX (maintaining the colon format)
      final lastPlaceViewedID = '$agentNumber:XXXXXX';
      await _storageService.saveString(_lastPlaceViewedIDKey, lastPlaceViewedID);
      print('HomeScreen: Updated lastPlaceViewedID to: $lastPlaceViewedID');
      
      // Switch to Summary tab within current layout (do not push a new MainLayout)
      MainLayoutTabSwitcher.of(context)?.switchMainTab(3);
    } catch (e) {
      print('HomeScreen: Error handling agent tap: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error: Failed to load agent details'),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  // void _showAgentToast(BuildContext context, AgentItem agent) {
  //   print('Agent tapped: ${agent.name} (${agent.id})');
  //   ScaffoldMessenger.of(context).showSnackBar(
  //     SnackBar(
  //       content: Text('Selected: ${agent.name} (${agent.id})'),
  //       duration: const Duration(seconds: 3),
  //       behavior: SnackBarBehavior.floating,
  //       margin: const EdgeInsets.only(bottom: 40, left: 16, right: 16),
  //       backgroundColor: Colors.blue.shade700,
  //       shape: RoundedRectangleBorder(
  //         borderRadius: BorderRadius.circular(8),
  //       ),
  //     ),
  //   );
  // }
}
}