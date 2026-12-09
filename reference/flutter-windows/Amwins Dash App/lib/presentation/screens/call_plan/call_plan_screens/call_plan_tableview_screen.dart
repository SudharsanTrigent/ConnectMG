import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/core/themes/text_styles.dart';
import 'package:dash/data/models/agent_map_modal.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/call_plan_tableview_view_model.dart';
import 'package:dash/presentation/view_models/optimise_routes_view_model.dart';
import 'package:dash/presentation/widgets/common/call_plan_date_range_pill.dart';
import 'package:dash/presentation/widgets/common/custom_button.dart';
import 'package:dash/presentation/widgets/common/main_layout_tab_switcher.dart';
import 'package:dash/presentation/widgets/common/custom_header.dart';
import 'package:dash/presentation/widgets/common/custom_segment.dart';
import 'package:dash/presentation/widgets/common/loading_indicator.dart';
import 'package:dash/presentation/widgets/map_widget.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'dart:async';

class CallPlanTableViewScreen extends StatefulWidget {
  final bool showHeader;

  const CallPlanTableViewScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<CallPlanTableViewScreen> createState() => _CallPlanTableViewScreenState();
}

class _CallPlanTableViewScreenState extends State<CallPlanTableViewScreen> {
  static const String _googleMapsApiKey =
      'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8';

  late final CallPlanTableViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  late final PageController _pageController;
  final MapWidgetController _mapController = MapWidgetController();
  final TextEditingController _agentSearchController = TextEditingController();
  bool _mapInitialized = false;
  Timer? _visibilityUpdateTimer;

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<CallPlanTableViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _pageController = PageController(initialPage: _viewModel.selectedSegment);
    
    // Set up callback to update map marker colors when agents are added/removed from scheduler
    // Scheduled = green; others = status color (active/suspended/cancelled)
    _viewModel.onMapVisibilityUpdate = (scheduledAgentNumbers) {
      _visibilityUpdateTimer?.cancel();
      _visibilityUpdateTimer = Timer(const Duration(milliseconds: 100), () {
        if (mounted && _viewModel.selectedSegment == 1) {
          _mapController.updateMarkerColors(scheduledAgentNumbers);
        }
      });
    };
    
    _viewModel.loadData();
  }

  @override
  void dispose() {
    _visibilityUpdateTimer?.cancel();
    _agentSearchController.dispose();
    _pageController.dispose();
    _viewModel.dispose();
    super.dispose();
  }

  void _handleTabSelected(int index) {
    if (!widget.showHeader) {
      _viewModel.clearStoredSearchLocation();
      _viewModel.clearStoredResults();
      _viewModel.clearStoredDateRange();
      MainLayoutTabSwitcher.of(context)?.switchMainTab(index);
      return;
    }
    if (index == 0) {
      _viewModel.clearStoredSearchLocation();
      _viewModel.clearStoredResults();
      _viewModel.clearStoredDateRange();
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
      return;
    } else if (index == 1) {
      _viewModel.clearStoredSearchLocation();
      _viewModel.clearStoredResults();
      _viewModel.clearStoredDateRange();
      Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
      return;
    } else if (index == 2) {
      _viewModel.clearStoredSearchLocation();
      _viewModel.clearStoredResults();
      Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
      return;
    } else if (index == 3) {
      _viewModel.clearStoredSearchLocation();
      _viewModel.clearStoredResults();
      _viewModel.clearStoredDateRange();
      Navigator.of(context).pushReplacementNamed(RouteNames.summary);
      return;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _viewModel,
      builder: (context, child) {
        return Stack(
          children: [
            Scaffold(
              backgroundColor: AppColors.background,
              body: Column(
                children: [
                  if (widget.showHeader)
                    CustomHeader(
                      selectedTabIndex: 2, // Call Plan tab index
                      onTabSelected: _handleTabSelected,
                      searchViewModel: _searchViewModel,
                      titleOverride: 'CP: BUILD',
                    ),
                  Expanded(
                    child: Row(
                      children: [
                        Expanded(
                          flex: 11,
                          child: _buildLeftSection(context),
                        ),
                        Expanded(
                          flex: 9,
                          child: _buildRightSection(context),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            if (_viewModel.isCreatingCallPlan)
              Positioned.fill(
                child: Container(
                  color: AppColors.black.withValues(alpha: 0.2),
                  child: const LoadingIndicator(
                    message: 'Creating call plan...',
                  ),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildLeftSection(BuildContext context) {
    return Container(
      color: AppColors.white,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: AppDimensions.padding16(context),
            child: Row(
              children: [
                Text(
                  'Search Results',
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    fontWeight: FontWeight.w500,
                    color: AppColors.textPrimary,
                    fontSize: AppDimensions.fontSize16(context),
                  ),
                ),
                if (_viewModel.agents.isNotEmpty)
                  Padding(
                    padding: EdgeInsets.only(left: AppDimensions.spaceSm(context)),
                    child: Text(
                      '(${_viewModel.filteredAgents.length})',
                      style: AppTextStyles.bodyMedium(context).copyWith(
                        fontWeight: FontWeight.w500,
                        color: AppColors.textSecondary,
                        fontSize: AppDimensions.fontSize16(context),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceMd(context)),
            child: _buildStatusLegend(context),
          ),
          SizedBox(height: AppDimensions.spaceSm(context)),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceMd(context)),
            child: SizedBox(
              height: AppDimensions.height38(context),
              child: CustomSegment(
                values: const ['List View', 'Map View'],
                initialIndex: _viewModel.selectedSegment,
                onChange: (index) {
                  _viewModel.setSegment(index);
                  _pageController.jumpToPage(index);
                },
              ),
            ),
          ),
          SizedBox(height: AppDimensions.spaceSm(context)),
          Expanded(child: _buildResultsContainer(context)),
        ],
      ),
    );
  }

  Widget _buildRightSection(BuildContext context) {
    return Container(
      color: AppColors.backgroundLight,
      child: Column(
        children: [
          Padding(
            padding: AppDimensions.padding16(context),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(children: [
                  const Icon(Icons.format_list_bulleted_outlined, color: AppColors.textPrimaryDark, size: 19),
                  SizedBox(width: AppDimensions.spaceSm(context)),
                  Text(
                    'Call Plan',
                    style: AppTextStyles.bodyMedium(context).copyWith(
                       fontWeight: FontWeight.w500,
                      color: AppColors.textPrimary,
                      fontSize: AppDimensions.fontSize16(context),
                    ),
                  ),
                ],),
                CallPlanDateRangePill(
                  dateRange: _viewModel.dateRangeLabel,
                  onPrevWeek: _viewModel.goPrevWeek,
                  onNextWeek: _viewModel.goNextWeek,
                  chevronBackgroundColor: AppColors.callPlanLegendsContainer,
                  chevronIconColor: AppColors.accentIconBlue,
                  dateBackgroundColor: AppColors.datePillBackground,
                ),
              ],
            ),
          ),
          SizedBox(height: AppDimensions.spaceSm(context)),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceMd(context)),
            child: _buildDayTabs(context),
          ),
          SizedBox(height: AppDimensions.spaceSm(context)),
          Expanded(
            child: _buildSelectedDayAgents(context),
          ),
          Container(
            padding: AppDimensions.padding12(context),
            color: AppColors.white,
            child: Row(
              children: [
                Expanded(
                  child: CustomButton(
                    text: 'Refine Search',
                    onPressed: () async {
                      await _viewModel.persistTableSelectedDay();
                      final origin = _viewModel.getOrigin();
                      await _viewModel.clearOrigin();
                      if (!mounted) return;
                      if (origin == 'build') {
                        Navigator.of(context).pop();
                        return;
                      }
                      Navigator.of(context).pushReplacementNamed(RouteNames.callPlanBuild);
                    },
                    backgroundColor: AppColors.backgroundLight,
                    textColor: AppColors.textSecondary,
                    borderRadius: AppDimensions.radius12(context),
                  ),
                ),
                SizedBox(width: AppDimensions.spaceSm(context)),
                Expanded(
                  child: Builder(
                    builder: (context) {
                      final isUpdateDisabled = !_viewModel.hasAnyAgents;
                      final isEditMode = _viewModel.isEditMode;
                      
                      return IgnorePointer(
                        ignoring: isUpdateDisabled,
                        child: Opacity(
                          opacity: isUpdateDisabled ? 0.6 : 1,
                          child: CustomButton(
                            text: isEditMode ? 'Update Call Plan' : 'Optimize Routes',
                            onPressed: () async {
                              // Check if there are any agents added across all days
                              if (!_viewModel.hasAnyAgents) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Please add some agents'),
                                    backgroundColor: AppColors.error,
                                    duration: Duration(seconds: 2),
                                  ),
                                );
                                return;
                              }

                              // In edit mode, directly update the call plan
                              if (isEditMode) {
                                final success = await _viewModel.createCallPlan();
                                if (!mounted) return;
                                if (success) {
                                  if (widget.showHeader) {
                                    Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
                                  } else {
                                    Navigator.of(context).popUntil((route) => route.isFirst);
                                  }
                                  return;
                                }
                                final message = _viewModel.errorMessage ??
                                    'Failed to update call plan';
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(message),
                                    backgroundColor: AppColors.error,
                                    duration: const Duration(seconds: 3),
                                  ),
                                );
                                return;
                              }

                              // In create mode, navigate to optimise routes
                              final optimiseViewModel = getIt<OptimiseRoutesViewModel>();
                              print('📋 TableView: Setting weekStart to optimise routes: ${_viewModel.weekStart}');
                              optimiseViewModel.weekStart = _viewModel.weekStart;
                              print('📋 TableView: Optimise routes weekStart after setting: ${optimiseViewModel.weekStart}');
                              await optimiseViewModel.setAssignedAgentsByDate(
                                _viewModel.assignedAgentsByDate,
                                apiKey: _googleMapsApiKey,
                              );
                              await _viewModel.clearSchedulerStorage();
                              print('📋 TableView: After setAssignedAgentsByDate, weekStart: ${optimiseViewModel.weekStart}');
                              
                              if (!mounted) return;
                              Navigator.of(context).pushNamed(RouteNames.optimiseRoutes);
                            },
                            backgroundColor: isUpdateDisabled
                                ? AppColors.backgroundLight
                                : AppColors.primaryBlueDark,
                            textColor: isUpdateDisabled
                                ? AppColors.textSecondary
                                : AppColors.white,
                            borderRadius: AppDimensions.radius12(context),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusLegend(BuildContext context) {
    return Container(
      height: AppDimensions.height38(context),
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceMd(context),
      ),
      decoration: BoxDecoration(
        color: AppColors.callPlanLegendsContainer,
        borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Icon( Icons.person, color: AppColors.textSecondary, size: 16),
              SizedBox(width: AppDimensions.spaceXs(context)),
              Text('Agent',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          _buildLegendDot(AppColors.primaryBlue, 'Active'),
          _buildLegendDot(AppColors.warning, 'Suspended'),
          _buildLegendDot(AppColors.error, 'Canceled'),
          _buildLegendDot(const Color(0xFF03ab36), 'Scheduled'),
        ],
      ),
    );
  }

  Widget _buildLegendDot(Color color, String label) {
    return Row(
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: TextStyle(fontSize: 12, color: color),
        ),
      ],
    );
  }

  Widget _buildResultsContainer(BuildContext context) {
    return Container(
      color: AppColors.datePillBackground,
      child: Container(
        margin: EdgeInsets.all(AppDimensions.spaceSm(context)),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
          color: AppColors.white,
        ),
        child: PageView(
          controller: _pageController,
          physics: const NeverScrollableScrollPhysics(),
          onPageChanged: _viewModel.setSegment,
          children: [
            _buildAgentList(context),
            ClipRRect(
              borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
              child: _buildAgentMap(context),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAgentList(BuildContext context) {
    if (_viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    final displayed = _viewModel.filteredAgents;
    if (_viewModel.agents.isEmpty) {
      return const Center(child: Text('No results'));
    }
    return Column(
      children: [
        // Client-side agent name / number search box (list view only)
        Padding(
          padding: EdgeInsets.fromLTRB(
            AppDimensions.spaceSm(context),
            AppDimensions.spaceSm(context),
            AppDimensions.spaceSm(context),
            0,
          ),
          child: SizedBox(
            height: AppDimensions.height38(context),
            child: TextField(
              controller: _agentSearchController,
              onChanged: _viewModel.setAgentSearchQuery,
              decoration: InputDecoration(
                hintText: 'Search by agent name or number...',
                hintStyle: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
                prefixIcon: const Icon(Icons.search, size: 18, color: AppColors.textSecondary),
                suffixIcon: _viewModel.agentSearchQuery.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear, size: 16, color: AppColors.textSecondary),
                        onPressed: () {
                          _agentSearchController.clear();
                          _viewModel.setAgentSearchQuery('');
                        },
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                      )
                    : null,
                contentPadding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceMd(context),
                  vertical: 0,
                ),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
                  borderSide: BorderSide(color: AppColors.divider),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
                  borderSide: BorderSide(color: AppColors.divider),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
                  borderSide: BorderSide(color: AppColors.primaryBlue, width: 1.5),
                ),
                filled: true,
                fillColor: AppColors.backgroundLight,
              ),
              style: AppTextStyles.bodySmall(context).copyWith(
                color: AppColors.textPrimary,
              ),
            ),
          ),
        ),
        if (displayed.isEmpty)
          Expanded(
            child: Center(
              child: Text(
                'No agents match your search',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
              ),
            ),
          )
        else
          Expanded(
            child: ListView.separated(
              padding: EdgeInsets.symmetric(
                horizontal: AppDimensions.spaceSm(context),
                vertical: AppDimensions.spaceSm(context),
              ),
              itemCount: displayed.length,
              separatorBuilder: (_, _) => SizedBox(height: AppDimensions.spaceSm(context)),
              itemBuilder: (context, index) {
                final agent = displayed[index];
                return _buildAgentTile(context, agent);
              },
            ),
          ),
      ],
    );
  }

  Widget _buildAgentMap(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        // Use ALL agents for map initialization - markers will be shown/hidden via JavaScript
        // This ensures the map is only loaded once with all agent data
        final allAgents = _viewModel.allAgentsForMap;
        
        // Calculate dynamic zoom based on agent positions and search location
        // Use visible agents for zoom calculation
        final calculatedZoom = _viewModel.calculateMapZoom() ?? 9;
        
        // Set initial marker colors once when map first loads (scheduled = green, others = status)
        if (!_mapInitialized) {
          WidgetsBinding.instance.addPostFrameCallback((_) async {
            await Future.delayed(const Duration(milliseconds: 1500));
            if (mounted && _viewModel.selectedSegment == 1) {
              await _mapController.updateMarkerColors(_viewModel.scheduledAgentNumbers);
              _mapInitialized = true;
            }
          });
        }

        return MapWidget(
          controller: _mapController,
          defaultLatitude: _viewModel.mapLatitude ?? 37.7749,
          defaultLongitude: _viewModel.mapLongitude ?? -122.4194,
          defaultZoom: calculatedZoom,
          apiKey: _googleMapsApiKey,
          height: constraints.maxHeight,
          width: constraints.maxWidth,
          agents: allAgents,
          scheduledAgentNumbers: _viewModel.scheduledAgentNumbers,
          userLatitude: _viewModel.userLatitude,
          userLongitude: _viewModel.userLongitude,
          userName: 'You',
          addOnlyInfoWindow: true,
          onAgentAdd: (agentNumber) {
            // Find agent from the full list (not filtered) to add to scheduled day
            final agent = _viewModel.agents.firstWhere(
              (item) => item.agentNumber == agentNumber,
              orElse: () => AgentMapModel(
                agentNumber: agentNumber,
                agentName1: '',
              ),
            );
            if (agent.agentNumber.isNotEmpty) {
              _addAgentFromList(context, agent);
            }
          },
        );
      },
    );
  }

  Widget _buildAgentTile(BuildContext context, AgentMapModel agent) {
    // When an agent is already added to the scheduler, mirror the map view:
    // show the agent in green and hide the add button for clarity.
    final bool isAdded = _viewModel.isAgentScheduled(agent.agentNumber);
    const Color scheduledGreen = Color(0xFF03ab36);
    final Color statusColor =
        isAdded ? scheduledGreen : _statusColor(agent.agentCurrentStatus);
    return Container(
      padding: AppDimensions.padding4(context),
      decoration: BoxDecoration(
        color: isAdded
            ? scheduledGreen.withValues(alpha: 0.12)
            : AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
      ),
      child: Row(
        children: [
          if (isAdded)
            const IconButton(
              onPressed: null,
              icon: Icon(Icons.check_circle, color: scheduledGreen),
            )
          else
            IconButton(
              onPressed: () => _addAgentFromList(context, agent),
              icon: const Icon(Icons.add_circle, color: AppColors.primaryBlueDark),
            ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          SizedBox(
            width: AppDimensions.width100(context),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.person, color: statusColor),
                Text(
                  agent.mktRepUsername ?? '',
                  style: AppTextStyles.bodySmall(context),
                ),
              ],
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${agent.agentName1} - (${agent.agentNumber})',
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    fontWeight: FontWeight.w600,
                    color: statusColor,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  agent.streetCityZipLine,
                  style: AppTextStyles.bodySmall(context).copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.location_on, color: AppColors.textSecondary),
            onPressed: () {
              _viewModel.setSegment(1);
              _pageController.jumpToPage(1);
              final latitude =
                  agent.lat != null ? double.tryParse(agent.lat!) : null;
              final longitude =
                  agent.long != null ? double.tryParse(agent.long!) : null;
              WidgetsBinding.instance.addPostFrameCallback((_) async {
                await Future.delayed(const Duration(milliseconds: 400));
                if (latitude != null && longitude != null) {
                  await _mapController.navigateToLocation(
                    latitude: latitude,
                    longitude: longitude,
                    zoomLevel: 15,
                  );
                }
                await Future.delayed(const Duration(milliseconds: 200));
                await _mapController.focusAgent(
                  agentNumber: agent.agentNumber,
                  zoomLevel: 15,
                );
                await Future.delayed(const Duration(milliseconds: 500));
                if (latitude != null && longitude != null) {
                  await _mapController.navigateToLocation(
                    latitude: latitude,
                    longitude: longitude,
                    zoomLevel: 15,
                  );
                }
                await _mapController.focusAgent(
                  agentNumber: agent.agentNumber,
                  zoomLevel: 15,
                );
              });
            },
          ),
        ],
      ),
    );
  }

  Color _statusColor(String? status) {
    switch (status) {
      case 'A':
        return AppColors.primaryBlue;
      case 'S':
        return AppColors.warning;
      case 'C':
        return AppColors.error;
      default:
        return AppColors.textSecondary;
    }
  }

  Widget _buildDayTabs(BuildContext context) {
    final days = _viewModel.weekDays;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: List.generate(days.length, (index) {
        final date = days[index];
        final isSelected = _viewModel.selectedDayIndex == index;
        return Expanded(
          child: GestureDetector(
            onTap: () => _viewModel.selectDay(index),
            child: Container(
              margin: EdgeInsets.symmetric(horizontal: AppDimensions.spaceSm(context)),
              padding: EdgeInsets.symmetric(
                vertical: AppDimensions.spaceMd(context),
              ),
              decoration: BoxDecoration(
                color: isSelected ? AppColors.primaryBlueDark : AppColors.backgroundLight,
                borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
              ),
              child: Column(
                children: [
                  Text(
                    DateFormat('d').format(date),
                    style: AppTextStyles.bodyMedium(context).copyWith(
                      color: isSelected ? AppColors.white : AppColors.textPrimary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    DateFormat('EEE').format(date).toUpperCase(),
                    style: AppTextStyles.bodySmall(context).copyWith(
                      color: isSelected ? AppColors.white : AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }),
    );
  }

  Widget _buildSelectedDayAgents(BuildContext context) {
    final agents = _viewModel.selectedDayAgents;
    return Container(
      color: AppColors.datePillBackground,
      child: Container(
        margin: EdgeInsets.all(AppDimensions.spaceSm(context)),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
          color: AppColors.white,
        ),
        clipBehavior: Clip.antiAlias,
        child: agents.isEmpty
            ? Center(
                child: Text(
                  'No agents added',
                  style: AppTextStyles.bodySmall(context).copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
              )
            : ReorderableListView.builder(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceSm(context),
                  vertical: AppDimensions.spaceSm(context),
                ),
                buildDefaultDragHandles: false,
                onReorder: _viewModel.reorderSelectedDayAgents,
                itemCount: agents.length,
                itemBuilder: (context, index) {
                  final agent = agents[index];
                  return Padding(
                    key: ValueKey(agent.agentNumber),
                    padding: EdgeInsets.only(
                      bottom: index == agents.length - 1
                          ? 0
                          : AppDimensions.spaceSm(context),
                    ),
                    child: _buildAssignedAgentTile(context, agent, index),
                  );
                },
              ),
      ),
    );
  }

  Widget _buildAssignedAgentTile(
    BuildContext context,
    AgentMapModel agent,
    int index,
  ) {
    final statusColor = _statusColor(agent.agentCurrentStatus);
    final isRemoving = _viewModel.isRemovingAgent;
    return Container(
      padding: AppDimensions.padding4(context),
      decoration: BoxDecoration(
        color: AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: isRemoving
                ? null
                : () async {
                    await _viewModel.removeAgentFromSelectedDay(agent);
                    if (!mounted) return;
                    final message = _viewModel.errorMessage;
                    if (message == null || message.isEmpty) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(message),
                        backgroundColor: AppColors.error,
                      ),
                    );
                  },
            icon: isRemoving && index == 0
                ? SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: AppColors.error,
                    ),
                  )
                : Icon(
                    Icons.remove_circle,
                    color: isRemoving
                        ? AppColors.error.withValues(alpha: 0.4)
                        : AppColors.error,
                  ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          SizedBox(
            width: AppDimensions.width100(context),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.person, color: statusColor),
                Text(
                  agent.mktRepUsername ?? '',
                  style: AppTextStyles.bodySmall(context),
                ),
              ],
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${agent.agentName1} - (${agent.agentNumber})',
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    fontWeight: FontWeight.w600,
                    color: statusColor,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  agent.streetCityZipLine,
                  style: AppTextStyles.bodySmall(context).copyWith(
                    color: AppColors.textSecondary,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          ReorderableDragStartListener(
            index: index,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: AppDimensions.spaceXs(context),
              ),
              child: const Icon(Icons.drag_handle, color: AppColors.textSecondary),
            ),
          ),
        ],
      ),
    );
  }

  void _addAgentFromList(BuildContext context, AgentMapModel agent) {
    final added = _viewModel.addAgentToSelectedDayWithResult(agent);
    if (!added) {
      final messenger = ScaffoldMessenger.of(context);
      messenger.hideCurrentSnackBar();
      messenger.showSnackBar(
        const SnackBar(
          backgroundColor: Colors.red,
          content: Text('Agent already added.'),
          duration: Duration(seconds: 2),
          behavior: SnackBarBehavior.fixed,
        ),
      );
    }
  }

  // Removed main screen modal; map view info window is the only modal.
}
