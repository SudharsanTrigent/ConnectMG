import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/services/sms_service.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/core/themes/text_styles.dart';
import 'package:dash/data/models/agent_map_modal.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/optimise_routes_view_model.dart';
import 'package:dash/presentation/widgets/common/call_plan_date_range_pill.dart';
import 'package:dash/presentation/widgets/common/custom_button.dart';
import 'package:dash/presentation/widgets/common/main_layout_tab_switcher.dart';
import 'package:dash/presentation/widgets/common/custom_header.dart';
import 'package:dash/presentation/widgets/common/loading_indicator.dart';
import 'package:dash/presentation/widgets/map_widget.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class OptimiseRoutesScreen extends StatefulWidget {
  final bool showHeader;

  const OptimiseRoutesScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<OptimiseRoutesScreen> createState() => _OptimiseRoutesScreenState();
}

class _OptimiseRoutesScreenState extends State<OptimiseRoutesScreen> {
  static const String _googleMapsApiKey =
      'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8';

  late final OptimiseRoutesViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  late final SmsService _smsService;
  late final StorageService _storageService;
  final MapWidgetController _mapController = MapWidgetController();

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<OptimiseRoutesViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _smsService = getIt<SmsService>();
    _storageService = getIt<StorageService>();
    // Load data including agents from storage (set by tableview screen)
    _viewModel.loadData(apiKey: _googleMapsApiKey);
  }

  @override
  void dispose() {
    _viewModel.dispose();
    super.dispose();
  }

  void _handleTabSelected(int index) {
    if (!widget.showHeader) {
      _viewModel.clearStoredResults();
      MainLayoutTabSwitcher.of(context)?.switchMainTab(index);
      return;
    }
    if (index == 0) {
      _viewModel.clearStoredResults();
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
      return;
    } else if (index == 1) {
      _viewModel.clearStoredResults();
      Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
      return;
    } else if (index == 2) {
      _viewModel.clearStoredResults();
      Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
      return;
    } else if (index == 3) {
      _viewModel.clearStoredResults();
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
                      titleOverride: 'CP: OPTIMISE ROUTES',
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
            child: Text(
              'Optimize Routes',
              style: AppTextStyles.bodyMedium(context).copyWith(
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
                fontSize: AppDimensions.fontSize16(context),
              ),
            ),
          ),
          Expanded(
            child: _buildMapImage(context),
          ),
        ],
      ),
    );
  }

  Widget _buildMapImage(BuildContext context) {
    final dayIndex = _viewModel.selectedDayIndex;
    final agents = _viewModel.getAgentsForDay(dayIndex);
    final routeData = _viewModel.getRouteDataForDay(dayIndex);

    print('🗺️ OptimiseRoutes Screen: Building map for day $dayIndex');
    print('  Agents count: ${agents.length}');
    print('  Route data: ${routeData != null ? "Available" : "Not available"}');
    if (routeData != null) {
      final polyline = routeData['polyline'] as String?;
      print('  Route polyline: ${polyline != null && polyline.isNotEmpty ? "Present (${polyline.length} chars)" : "Missing or empty"}');
    }
    print('  Is loading: ${_viewModel.isLoading}');

    if (_viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    // If no agents, show placeholder message
    if (agents.isEmpty) {
      print('  No agents for this day - showing placeholder');
      return Center(
        child: Padding(
          padding: AppDimensions.padding16(context),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.map_outlined,
                size: 48,
                color: AppColors.textSecondary.withValues(alpha: 0.5),
              ),
              SizedBox(height: AppDimensions.spaceMd(context)),
              Text(
                'No agents assigned for this day',
                style: AppTextStyles.bodyMedium(context).copyWith(
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.w500,
                ),
                textAlign: TextAlign.center,
              ),
              SizedBox(height: AppDimensions.spaceSm(context)),
              Text(
                'Add agents to see optimized routes',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary.withValues(alpha: 0.7),
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      );
    }

    // Calculate map center from agents or use user location
    double? centerLat = _viewModel.userLatitude;
    double? centerLng = _viewModel.userLongitude;
    int zoom = 12;

    if (agents.isNotEmpty) {
      // Calculate center from agents
      double totalLat = 0;
      double totalLng = 0;
      int validCount = 0;
      
      for (var agent in agents) {
        final lat = agent.lat != null ? double.tryParse(agent.lat!) : null;
        final lng = agent.long != null ? double.tryParse(agent.long!) : null;
        if (lat != null && lng != null) {
          totalLat += lat;
          totalLng += lng;
          validCount++;
        }
      }
      
      if (validCount > 0) {
        centerLat = totalLat / validCount;
        centerLng = totalLng / validCount;
        // Adjust zoom based on number of agents
        if (agents.length == 1) {
          zoom = 13;
        } else if (agents.length <= 3) {
          zoom = 11;
        } else {
          zoom = 10;
        }
      }
    }

    if (centerLat == null || centerLng == null) {
      return Center(
        child: Text(
          'Unable to determine map location',
          style: AppTextStyles.bodySmall(context).copyWith(
            color: AppColors.textSecondary,
          ),
        ),
      );
    }

    return Container(
      margin: EdgeInsets.all(AppDimensions.spaceSm(context)),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
        color: AppColors.white,
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.1),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
        child: LayoutBuilder(
          builder: (context, constraints) {
            return MapWidget(
              controller: _mapController,
              defaultLatitude: centerLat!,
              defaultLongitude: centerLng!,
              defaultZoom: zoom,
              apiKey: _googleMapsApiKey,
              height: constraints.maxHeight,
              width: constraints.maxWidth,
              agents: agents,
              userLatitude: _viewModel.userLatitude,
              userLongitude: _viewModel.userLongitude,
              userName: 'You',
              addOnlyInfoWindow: false,
              showInfoWindowIcons: true, // Enable SMS icons in optimise routes
              routePolyline: routeData?['polyline'] as String?,
              onSmsClick: (agentName, agentAddress, agentNumber) {
                _handleSmsClick(context, agentName, agentAddress, agentNumber);
              },
            );
          },
        ),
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
                  const Icon(Icons.format_list_bulleted_outlined,
                      color: AppColors.textPrimaryDark, size: 19),
                  SizedBox(width: AppDimensions.spaceSm(context)),
                  Text(
                    'Call Plan',
                    style: AppTextStyles.bodyMedium(context).copyWith(
                      fontWeight: FontWeight.w500,
                      color: AppColors.textPrimary,
                      fontSize: AppDimensions.fontSize16(context),
                    ),
                  ),
                ]),
                CallPlanDateRangePill(
                  dateRange: _viewModel.dateRangeLabel,
                  onPrevWeek: () => _viewModel.goPrevWeek(apiKey: _googleMapsApiKey),
                  onNextWeek: () => _viewModel.goNextWeek(apiKey: _googleMapsApiKey),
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
          Divider(
            color: AppColors.divider,
            height: AppDimensions.spaceMd(context),
            thickness: 1,
            indent: AppDimensions.spaceMd(context),
            endIndent: AppDimensions.spaceMd(context),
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
                // Back to List button
                Expanded(
                  child: CustomButton(
                    text: 'Back to List',
                    onPressed: () {
                      Navigator.of(context).pop();
                    },
                    backgroundColor: AppColors.backgroundLight,
                    textColor: AppColors.textPrimary,
                    borderRadius: AppDimensions.radius12(context),
                  ),
                ),
                SizedBox(width: AppDimensions.spaceMd(context)),
                // Create Call Plan button
                Expanded(
                  child: Builder(
                    builder: (context) {
                      final isUpdateDisabled = !_viewModel.hasAnyAgents;
                      return IgnorePointer(
                        ignoring: isUpdateDisabled,
                        child: Opacity(
                          opacity: isUpdateDisabled ? 0.6 : 1,
                          child: CustomButton(
                            text: 'Create Call Plan',
                            onPressed: () async {
                              if (_viewModel.isCreatingCallPlan) return;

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
                                  'Failed to create call plan';
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(message),
                                  backgroundColor: AppColors.error,
                                  duration: const Duration(seconds: 3),
                                ),
                              );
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

  Widget _buildDayTabs(BuildContext context) {
    final days = _viewModel.weekDays;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: List.generate(days.length, (index) {
        final date = days[index];
        final isSelected = _viewModel.selectedDayIndex == index;
        final agents = _viewModel.getAgentsForDay(index);
        return Expanded(
          child: GestureDetector(
            onTap: () => _viewModel.selectDay(index, apiKey: _googleMapsApiKey),
            child: Container(
              margin: EdgeInsets.symmetric(horizontal: AppDimensions.spaceSm(context)),
              padding: EdgeInsets.symmetric(
                vertical: AppDimensions.spaceMd(context),
              ),
              decoration: BoxDecoration(
                color: isSelected
                    ? AppColors.primaryBlueDark
                    : AppColors.backgroundLight,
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
                      color: isSelected
                          ? AppColors.white
                          : AppColors.textSecondary,
                    ),
                  ),
                  if (agents.isNotEmpty)
                    Container(
                      margin: const EdgeInsets.only(top: 4),
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: isSelected
                            ? AppColors.white.withValues(alpha: 0.3)
                            : AppColors.primaryBlueDark.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        '${agents.length}',
                        style: AppTextStyles.bodySmall(context).copyWith(
                          color: isSelected
                              ? AppColors.white
                              : AppColors.primaryBlueDark,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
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
    final dayIndex = _viewModel.selectedDayIndex;
    // Use optimized agents if available, otherwise use assigned agents
    final optimizedAgents = _viewModel.getOptimizedAgentsForDay(dayIndex);
    final agents = optimizedAgents.isNotEmpty
        ? optimizedAgents
        : _viewModel.getAgentsForDay(dayIndex);

    if (agents.isEmpty) {
      return Center(
        child: Text(
          'No agents added',
          style: AppTextStyles.bodySmall(context).copyWith(
            color: AppColors.textSecondary,
          ),
        ),
      );
    }

    return ListView.builder(
      padding: EdgeInsets.zero,
      itemCount: agents.length,
      itemBuilder: (context, index) {
        final agent = agents[index];
        return Padding(
          padding: EdgeInsets.only(
            bottom: index == agents.length - 1
                ? 0
                : AppDimensions.spaceSm(context),
          ),
          child: _buildAssignedAgentTile(context, agent, index),
        );
      },
    );
  }

  Widget _buildAssignedAgentTile(
    BuildContext context,
    AgentMapModel agent,
    int index,
  ) {
    final statusColor = _statusColor(agent.agentCurrentStatus);
    return Container(
      padding: AppDimensions.padding4(context),
      decoration: BoxDecoration(
        color: AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
      ),
      child: Row(
        children: [
          Container(
            width: 18,
            height: 18,
            decoration: BoxDecoration(
              color: AppColors.primaryBlueDark,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                '${index + 1}',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          SizedBox(
            width: AppDimensions.width60(context),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.person, color: statusColor, size: 16),
                Text(
                  agent.mktRepUsername ?? '',
                  style: AppTextStyles.bodySmall(context).copyWith(
                    fontSize: 10,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: AppDimensions.spaceRg(context)),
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

  /// Handle SMS icon click from map
  Future<void> _handleSmsClick(
    BuildContext context,
    String agentName,
    String agentAddress,
    String? agentNumber,
  ) async {
    // Check if mobile number exists
    final mobileNumber = _storageService.getMobileNumber();
    if (!_smsService.isMobileNumberValid(mobileNumber)) {
      // Show notification instead of modal
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Please update your mobile number to send SMS'),
            duration: Duration(seconds: 2),
          ),
        );
      }
      return;
    }
    
    // Mobile number exists, send SMS
    await _sendAgentSms(context, agentName, agentAddress, agentNumber);
  }

  /// Send SMS with agent information
  Future<void> _sendAgentSms(
    BuildContext context,
    String agentName,
    String agentAddress,
    String? agentNumber,
  ) async {
    try {
      final success = await _smsService.sendAgentSms(
        agentName: agentName,
        agentAddress: agentAddress,
        agentNumber: agentNumber,
      );

      if (!mounted) return;

      if (success) {
        // Show success toast
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.success,
            content: Text('SMS sent successfully'),
            duration: Duration(seconds: 2),
          ),
        );
      } else {
        // Show failure toast
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Failed to send SMS. Please try again.'),
            duration: Duration(seconds: 2),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.error,
          content: Text('Error sending SMS: $e'),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }
}
