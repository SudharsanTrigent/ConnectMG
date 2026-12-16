import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_assets.dart';
import '../../../core/services/dependency_injection.dart';
import '../../../core/services/storage_service.dart';
import '../../../core/services/user_data_service.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../routes/route_names.dart';
import '../../view_models/agent_search_view_model.dart';
import '../../view_models/call_plan_screen_view_model.dart';
import '../../view_models/call_plan_tableview_view_model.dart';
import '../../widgets/call_plan_row.dart';
import '../../widgets/common/custom_header.dart';
import '../../widgets/existing_call_plans_panel.dart';

class CallPlanScreen extends StatefulWidget {
  final bool showHeader;

  const CallPlanScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<CallPlanScreen> createState() => _CallPlanScreenState();
}

class _CallPlanScreenState extends State<CallPlanScreen> {
  AgentSearchViewModel? _searchViewModel;
  late final CallPlanScreenViewModel _viewModel;
  late final StorageService _storageService;
  late final UserDataService _userDataService;
  int _selectedTabIndex = 2; // Call Plan tab index
  static const String _callPlanStartDateKey = 'call_plan_selected_start_date';
  static const String _callPlanEndDateKey = 'call_plan_selected_end_date';
  static const String _callPlanTableOriginKey = 'call_plan_tableview_origin';
  static const String _callPlanFlowModeKey = 'call_plan_flow_mode';

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<CallPlanScreenViewModel>();
    _storageService = getIt<StorageService>();
    _userDataService = getIt<UserDataService>();
    if (widget.showHeader) {
      _searchViewModel = getIt<AgentSearchViewModel>();
    }
    _clearCallPlanSchedulerDataOnEnter();
    _viewModel.loadCallPlans();
  }

  /// Clear persisted call plan scheduler and table selected-day when user enters
  /// Call Plan screen, so the next create/refine flow starts without a stale weekday.
  Future<void> _clearCallPlanSchedulerDataOnEnter() async {
    final username = _userDataService.getLoginUsername();
    await _storageService.clearCallPlanSchedulerData(username);
    await _storageService.remove(CallPlanTableViewModel.selectedDayStorageKey);
  }

  @override
  void dispose() {
    super.dispose();
  }

  void _handleTabSelected(int index) {
    if (index == _selectedTabIndex) return;
    if (index == 0) {
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
      return;
    } else if (index == 1) {
      Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
      return;
    } else if (index == 2) {
      setState(() => _selectedTabIndex = index);
      return;
    } else if (index == 3) {
      Navigator.of(context).pushReplacementNamed(RouteNames.summary);
      return;
    }
    setState(() => _selectedTabIndex = index);
  }

  Future<void> _persistWeekDates(DateTime startDate, DateTime endDate) async {
    await _storageService.saveString(
      _callPlanStartDateKey,
      startDate.toIso8601String(),
    );
    await _storageService.saveString(
      _callPlanEndDateKey,
      endDate.toIso8601String(),
    );
  }

  Future<void> _navigateToCreate() async {
    await _persistWeekDates(_viewModel.weekStart, _viewModel.weekEnd);
    await _storageService.saveString(_callPlanFlowModeKey, 'build');
    await _storageService.remove(CallPlanTableViewModel.selectedDayStorageKey);
    if (!mounted) return;
    Navigator.of(context).pushNamed(RouteNames.callPlanBuild);
  }

  Future<void> _navigateToEditForWeek(
    DateTime weekStart,
    DateTime weekEnd,
  ) async {
    await _persistWeekDates(weekStart, weekEnd);
    await _storageService.saveString(_callPlanTableOriginKey, 'plan');
    await _storageService.saveString(_callPlanFlowModeKey, 'edit');
    await _storageService.remove(CallPlanTableViewModel.selectedDayStorageKey);
    if (!mounted) return;
    Navigator.of(context).pushNamed(RouteNames.callPlanTableView);
  }

  Future<void> _navigateToWork() async {
    await _persistWeekDates(_viewModel.weekStart, _viewModel.weekEnd);
    if (!mounted) return;
    Navigator.of(context).pushNamed(RouteNames.callPlanWork);
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _viewModel,
      builder: (context, child) {
        return Scaffold(
          backgroundColor: AppColors.background,
          body: widget.showHeader
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    CustomHeader(
                      selectedTabIndex: _selectedTabIndex,
                      onTabSelected: _handleTabSelected,
                      searchViewModel: _searchViewModel!,
                    ),
                    Expanded(child: _buildCenteredContent(context)),
                  ],
                )
              : _buildCenteredContent(context),
        );
      },
    );
  }

  Widget _buildCenteredContent(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final padding = AppDimensions.padding16(context);
        final panelMaxHeight = constraints.maxHeight - padding.vertical;

        return Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1100),
            child: Padding(
              padding: padding,
              child: _buildCallPlanLayout(
                context,
                panelMaxHeight: panelMaxHeight,
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildCallPlanLayout(
    BuildContext context, {
    required double panelMaxHeight,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        ExistingCallPlansPanel(
          weeks: _viewModel.existingCallPlans,
          isLoading: _viewModel.isLoading,
          maxHeight: panelMaxHeight,
          onEditWeek: (week) => _navigateToEditForWeek(
            week.weekStart,
            week.weekEnd,
          ),
        ),
        SizedBox(width: AppDimensions.spaceMd(context)),
        Expanded(child: _buildMainCallPlanCard(context)),
      ],
    );
  }

  Widget _buildMainCallPlanCard(BuildContext context) {
    final actions = <CallPlanToolbarAction>[
      CallPlanToolbarAction(
        label: 'Create',
        icon: Icons.add,
        assetPath: AppAssets.callPlanCreate,
        enabled: _viewModel.canCreate,
        onPressed: _navigateToCreate,
      ),
      CallPlanToolbarAction(
        label: 'Edit',
        icon: Icons.edit,
        assetPath: AppAssets.callPlanEdit,
        enabled: _viewModel.canEdit,
        onPressed: () => _navigateToEditForWeek(
          _viewModel.weekStart,
          _viewModel.weekEnd,
        ),
      ),
      if (_viewModel.showWork)
        CallPlanToolbarAction(
          label: 'Work',
          icon: Icons.playlist_add_check,
          assetPath: AppAssets.callPlanWork,
          enabled: true,
          onPressed: _navigateToWork,
        ),
    ];

    return Container(
      padding: AppDimensions.padding20(context),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.08),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: CallPlanRow(
        dateRange: _viewModel.dateRangeLabel,
        onPrevWeek: _viewModel.goPrevWeek,
        onNextWeek: _viewModel.goNextWeek,
        actions: actions,
      ),
    );
  }
}
