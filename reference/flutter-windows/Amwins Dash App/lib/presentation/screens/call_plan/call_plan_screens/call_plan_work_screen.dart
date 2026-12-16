import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/services/sms_service.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/widgets/common/mobile_number_modal.dart';
import 'package:dash/core/themes/text_styles.dart';
import 'package:dash/data/models/agent_map_modal.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/call_plan_work_view_model.dart';
import 'package:dash/presentation/widgets/common/call_plan_date_range_pill.dart';
import 'package:dash/presentation/widgets/common/custom_button.dart';
import 'package:dash/presentation/widgets/common/main_layout_tab_switcher.dart';
import 'package:dash/presentation/widgets/common/custom_header.dart';
import 'package:dash/presentation/widgets/common/custom_segment.dart';
import 'package:dash/presentation/widgets/common/loading_indicator.dart';
import 'package:dash/presentation/widgets/map_widget.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class CallPlanWorkScreen extends StatefulWidget {
  final bool showHeader;

  const CallPlanWorkScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<CallPlanWorkScreen> createState() => _CallPlanWorkScreenState();
}

class _CallPlanWorkScreenState extends State<CallPlanWorkScreen> {
  static const String _googleMapsApiKey =
      'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8';
  static const String _lastPlaceViewedIDKey = 'lastPlaceViewedID';

  late final CallPlanWorkViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  late final PageController _pageController;
  late final StorageService _storageService;
  late final SmsService _smsService;
  final MapWidgetController _mapController = MapWidgetController();
  final MapWidgetController _overviewMapController = MapWidgetController();
  bool _isFocusingAgent = false;
  String? _pendingFocusAgentNumber;
  double? _pendingFocusLongitude;
  double? _pendingFocusLatitude;

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<CallPlanWorkViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _storageService = getIt<StorageService>();
    _smsService = getIt<SmsService>();
    _pageController = PageController(initialPage: _viewModel.selectedSegment);
    _viewModel.onCheckedAgentsUpdate = (checkedAgentNumbers) {
      _mapController.updateMarkerColors(checkedAgentNumbers);
      _overviewMapController.updateMarkerColors(checkedAgentNumbers);
    };
    _viewModel.loadData(apiKey: _googleMapsApiKey);
  }

  @override
  void dispose() {
    _pageController.dispose();
    _viewModel.dispose();
    super.dispose();
  }

  void _handleTabSelected(int index) {
    if (!widget.showHeader) {
      MainLayoutTabSwitcher.of(context)?.switchMainTab(index);
      return;
    }
    if (index == 0) {
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
      return;
    } else if (index == 1) {
      Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
      return;
    } else if (index == 2) {
      Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
      return;
    } else if (index == 3) {
      Navigator.of(context).pushReplacementNamed(RouteNames.summary);
      return;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _viewModel,
      builder: (context, child) {
        return Scaffold(
          backgroundColor: AppColors.background,
          body: Column(
            children: [
              if (widget.showHeader)
                CustomHeader(
                  selectedTabIndex: 2, // Call Plan tab index
                  onTabSelected: _handleTabSelected,
                  searchViewModel: _searchViewModel,
                  titleOverride: 'CP: WORK',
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
              'Route Details',
              style: AppTextStyles.bodyMedium(context).copyWith(
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
                fontSize: AppDimensions.fontSize16(context),
              ),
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
                values: const ['Map View', 'Overview'],
                initialIndex: _viewModel.selectedSegment,
                onChange: (index) {
                  _viewModel.setSegment(index);
                  _pageController.jumpToPage(index);
                },
              ),
            ),
          ),
          SizedBox(height: AppDimensions.spaceMd(context)),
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
                Row(
                  children: [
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
                  ],
                ),
                CustomButton(
                  text: 'Edit',
                  icon: Icons.edit,
                  onPressed: () async {
                    await _viewModel.persistWeekRange();
                    if (!mounted) return;
                    await _storageService.saveString(
                      'call_plan_tableview_origin',
                      'plan',
                    );
                    await _storageService.saveString(
                      'call_plan_flow_mode',
                      'edit',
                    );
                    if (!mounted) return;
                    if (widget.showHeader) {
                      Navigator.of(context).pushReplacementNamed(RouteNames.callPlanTableView);
                    } else {
                      Navigator.of(context).pushNamed(RouteNames.callPlanTableView);
                    }
                  },
                  backgroundColor: AppColors.transparent,
                  textColor: AppColors.textPrimary,
                  borderRadius: AppDimensions.radius8(context),
                  padding: EdgeInsets.symmetric(
                    horizontal: AppDimensions.spaceMd(context),
                    vertical: AppDimensions.spaceSm(context),
                  ),
                ),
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
              Icon(Icons.person, color: AppColors.textSecondary, size: 16),
              SizedBox(width: AppDimensions.spaceXs(context)),
              Text(
                'Agent',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          _buildLegendDot(AppColors.primaryBlue, 'Active'),
          _buildLegendDot(AppColors.warning, 'Suspended'),
          _buildLegendDot(AppColors.error, 'Canceled'),
          _buildLegendDot(const Color(0xFF03ab36), 'Checked'),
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
      child: Stack(
        children: [
          Container(
            margin: EdgeInsets.all(AppDimensions.spaceSm(context)),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
              color: AppColors.white,
            ),
            child: PageView(
              controller: _pageController,
              physics: const NeverScrollableScrollPhysics(),
              onPageChanged: (index) {
                _viewModel.setSegment(index);
                if (index == 0 && _pendingFocusAgentNumber != null) {
                  final agentNumber = _pendingFocusAgentNumber!;
                  final latitude = _pendingFocusLatitude;
                  final longitude = _pendingFocusLongitude;
                  Future.delayed(const Duration(milliseconds: 400), () async {
                    if (!mounted) return;
                    if (latitude != null && longitude != null) {
                      await _mapController.navigateToLocation(
                        latitude: latitude,
                        longitude: longitude,
                        zoomLevel: 15,
                      );
                    }
                    await Future.delayed(const Duration(milliseconds: 200));
                    await _mapController.focusAgent(
                      agentNumber: agentNumber,
                      zoomLevel: 15,
                    );
                    if (!mounted) return;
                    setState(() {
                      _pendingFocusAgentNumber = null;
                      _pendingFocusLatitude = null;
                      _pendingFocusLongitude = null;
                      _isFocusingAgent = false;
                    });
                  });
                }
              },
              children: [
                ClipRRect(
                  borderRadius:
                      BorderRadius.circular(AppDimensions.radius8(context)),
                  child: _buildAgentMap(context),
                ),
                _buildOverviewPlaceholder(context),
              ],
            ),
          ),
          if (_isFocusingAgent)
            Positioned.fill(
              child: Container(
                margin: EdgeInsets.all(AppDimensions.spaceSm(context)),
                decoration: BoxDecoration(
                  color: AppColors.black.withValues(alpha: 0.2),
                  borderRadius:
                      BorderRadius.circular(AppDimensions.radius8(context)),
                ),
                child: const LoadingIndicator(
                  message: 'Loading...',
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildOverviewPlaceholder(BuildContext context) {
    final dayIndex = _viewModel.selectedDayIndex;
    final agents = _viewModel.selectedDayAgents;
    final routeData = _viewModel.getRouteDataForSelectedDay();

    if (_viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    // If no agents, show placeholder message
    if (agents.isEmpty) {
      return Center(
        child: Text(
          'No agents for this day',
          style: AppTextStyles.bodyMedium(context).copyWith(
            color: AppColors.textSecondary,
            fontWeight: FontWeight.w500,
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
              controller: _overviewMapController,
              defaultLatitude: centerLat!,
              defaultLongitude: centerLng!,
              defaultZoom: zoom,
              apiKey: _googleMapsApiKey,
              height: constraints.maxHeight,
              width: constraints.maxWidth,
              agents: agents,
              scheduledAgentNumbers: _viewModel.checkedAgentNumbers,
              userLatitude: _viewModel.userLatitude,
              userLongitude: _viewModel.userLongitude,
              userName: 'You',
              addOnlyInfoWindow: false,
              showInfoWindowIcons: true,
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

  Widget _buildAgentMap(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        return MapWidget(
          controller: _mapController,
          defaultLatitude: _viewModel.userLatitude ?? 37.7749,
          defaultLongitude: _viewModel.userLongitude ?? -122.4194,
          defaultZoom: 9,
          apiKey: _googleMapsApiKey,
          height: constraints.maxHeight,
          width: constraints.maxWidth,
          agents: _viewModel.allWeekAgents,
          scheduledAgentNumbers: _viewModel.checkedAgentNumbers,
          userLatitude: _viewModel.userLatitude,
          userLongitude: _viewModel.userLongitude,
          userName: 'You',
          addOnlyInfoWindow: false,
          onSmsClick: (agentName, agentAddress, agentNumber) {
            _handleSmsClick(context, agentName, agentAddress, agentNumber);
          },
        );
      },
    );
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
                      color:
                          isSelected ? AppColors.white : AppColors.textSecondary,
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
    if (_viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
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
    return ListView.separated(
      padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceMd(context)),
      itemCount: agents.length,
      separatorBuilder: (_, _) => SizedBox(height: AppDimensions.spaceSm(context)),
      itemBuilder: (context, index) {
        final agent = agents[index];
        return _buildAgentTile(
          context,
          agent,
          showCheckbox: _viewModel.isCurrentOrFutureWeek,
        );
      },
    );
  }

  Widget _buildAgentTile(
    BuildContext context,
    AgentMapModel agent, {
    required bool showCheckbox,
  }) {
    final statusColor = _statusColor(agent.agentCurrentStatus);
    return GestureDetector(
      onTap: () {
        if (_isFocusingAgent) return;
        setState(() => _isFocusingAgent = true);
        final agentNumber = agent.agentNumber;
        final latitude = agent.lat != null ? double.tryParse(agent.lat!) : null;
        final longitude = agent.long != null ? double.tryParse(agent.long!) : null;

        if (_viewModel.selectedSegment == 0) {
          WidgetsBinding.instance.addPostFrameCallback((_) async {
            if (latitude != null && longitude != null) {
              await _mapController.navigateToLocation(
                latitude: latitude,
                longitude: longitude,
                zoomLevel: 15,
              );
            }
            await Future.delayed(const Duration(milliseconds: 200));
            await _mapController.focusAgent(
              agentNumber: agentNumber,
              zoomLevel: 15,
            );
            await Future.delayed(const Duration(milliseconds: 300));
            if (!mounted) return;
            setState(() => _isFocusingAgent = false);
          });
          return;
        }

        _pendingFocusAgentNumber = agentNumber;
        _pendingFocusLatitude = latitude;
        _pendingFocusLongitude = longitude;
        _viewModel.setSegment(0);
        _pageController.animateToPage(
          0,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeInOut,
        );

        Future.delayed(const Duration(milliseconds: 900), () {
          if (!mounted) return;
          if (_isFocusingAgent && _pendingFocusAgentNumber != null) {
            _pendingFocusAgentNumber = null;
            setState(() => _isFocusingAgent = false);
          }
        });
      },
      child: Container(
        padding: AppDimensions.padding4(context),
        decoration: BoxDecoration(
          color: AppColors.backgroundLight,
          borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
        ),
        child: Row(
          children: [
            if (showCheckbox)
              Checkbox(
                value: _viewModel.isAgentChecked(agent.agentNumber),
                onChanged: (value) {
                  _viewModel.toggleAgentChecked(agent, value ?? false);
                },
              )
            else
              SizedBox(width: AppDimensions.spaceMd(context)),
            if (showCheckbox) SizedBox(width: AppDimensions.spaceSm(context)),
            SizedBox(
              width: AppDimensions.width60(context),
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
              icon: const Icon(Icons.chevron_right, color: AppColors.textSecondary),
              onPressed: () => _openSummaryForAgent(agent.agentNumber),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openSummaryForAgent(String agentNumber) async {
    if (agentNumber.isEmpty) return;
    final lastPlaceViewedID = '$agentNumber:$agentNumber';
    await _storageService.saveString(_lastPlaceViewedIDKey, lastPlaceViewedID);
    if (!mounted) return;
    if (widget.showHeader) {
      Navigator.of(context).pushReplacementNamed(RouteNames.summary);
    } else {
      MainLayoutTabSwitcher.of(context)?.switchMainTab(3);
    }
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
            content: Text('Please update your mobile number to get agent details'),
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
