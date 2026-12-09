import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/constants/app_assets.dart';
import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/services/sms_service.dart';
import 'package:dash/core/services/email_service.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/widgets/common/email_draft_modal.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/summary_view_model.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:window_manager/window_manager.dart';

import '../../widgets/common/custom_header.dart';
import '../../widgets/common/loading_indicator.dart';
import '../../widgets/common/agent_info_card.dart';
import '../../widgets/common/list_card_widget.dart';
import '../../widgets/common/eo_license_modal_widget.dart';
import '../../widgets/common/checkin_error_modal_widget.dart';
import '../../widgets/map_widget.dart';
import '../../widgets/performance_metrics_widget.dart';
import '../../widgets/agent_edit_modal_widget.dart';
import '../../widgets/rater_competitors_modal_widget.dart';
import '../../widgets/contact_edit_modal_widget.dart';

class SummaryScreen extends StatefulWidget {
  final bool showHeader;
  final VoidCallback? onShowNotes;
  
  const SummaryScreen({
    super.key,
    this.showHeader = true,
    this.onShowNotes,
  });

  @override
  State<SummaryScreen> createState() => _SummaryScreenState();
}

class _SummaryScreenState extends State<SummaryScreen> {
  late final SummaryViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  late final SmsService _smsService;
  late final EmailService _emailService;
  late final StorageService _storageService;
  int _selectedTabIndex = 3; // Summary tab is index 3
  final GlobalKey _editButtonKey = GlobalKey();
  final GlobalKey _raterEditIconKey = GlobalKey();
  final GlobalKey _competitorsEditIconKey = GlobalKey();
  final GlobalKey _eoLicenseCardKey = GlobalKey();
  final GlobalKey _eoChevronIconKey = GlobalKey();
  // Store edit icon keys for contacts (one per contact item)
  final Map<int, GlobalKey> _contactEditIconKeys = {};

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<SummaryViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _smsService = getIt<SmsService>();
    _emailService = getIt<EmailService>();
    _storageService = getIt<StorageService>();
    _viewModel.addListener(_onViewModelChanged);
    _searchViewModel.addListener(_onViewModelChanged);
    
    // Set up error callback for check-in errors
    _viewModel.onCheckInError = (errorMessage) {
      if (mounted) {
        CheckInErrorModalWidget.show(
          context: context,
          errorMessage: errorMessage,
        );
      }
    };
    
    // Set up success callback for check-in/check-out success
    _viewModel.onCheckInSuccess = (message) {
      if (mounted) {
        CheckInErrorModalWidget.showSuccess(
          context: context,
          message: message,
        );
      }
    };
    
    _setupWindow();
    // Only call onScreenLoad if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout will handle it
    if (widget.showHeader) {
      _viewModel.onScreenLoad();
      // Start auto check-in timer when screen loads
      print('SummaryScreen: Standalone screen, starting check-in timer');
      _viewModel.startAutoCheckInTimer();
    } else {
      // Even if used in MainLayout, we should ensure timer is started when screen becomes visible
      // This is a fallback in case MainLayout doesn't start it
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          print('SummaryScreen: Used in MainLayout, ensuring check-in timer is started');
          _viewModel.startAutoCheckInTimer();
        }
      });
    }
    
    // Ensure timer is always running when summary screen is active
    // This handles cases where screen is rebuilt or agent is switched
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        // Small delay to ensure screen is fully built
        Future.delayed(const Duration(milliseconds: 100), () {
          if (mounted) {
            print('SummaryScreen: Ensuring timer is running (regardless of conditions)');
            _viewModel.startAutoCheckInTimer();
          }
        });
      }
    });
  }

  void _onViewModelChanged() {
    setState(() {});
  }

  Future<void> _setupWindow() async {
    await windowManager.setMaximizable(true);
  }

  @override
  void dispose() {
    // Stop auto check-in timer when screen is disposed
    if (widget.showHeader) {
      _viewModel.stopAutoCheckInTimer();
    }
    _viewModel.removeListener(_onViewModelChanged);
    _searchViewModel.removeListener(_onViewModelChanged);
    // Only dispose if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout manages the lifecycle
    if (widget.showHeader) {
      _viewModel.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Only start timer in build() if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout manages the timer lifecycle
    if (widget.showHeader) {
      // CRITICAL: Ensure timer is ALWAYS running when summary screen is built/visible
      // This runs REGARDLESS of any condition - agent switch, screen rebuild, etc.
      // The timer should run every 57 seconds when summary screen is active
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          print('SummaryScreen: build() - Ensuring timer is running (standalone screen)');
          _viewModel.startAutoCheckInTimer();
        }
      });
    }
    // Note: When used in MainLayout, MainLayout._loadScreenForTab() manages timer start/stop
    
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
                      if (index == 0) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.home);
                      } else if (index == 1) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.prospects);
                      } else if (index == 2) {
                        Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
                      } else if (index == 3) {
                        setState(() => _selectedTabIndex = index);
                      }
                    },
                    searchViewModel: _searchViewModel,
                  ),
                  // BODY
                  Expanded(
                    child: Padding(
                      padding: AppDimensions.padding16(context),
                      child: _buildSummaryContent(),
                    ),
                  ),
                ],
              ),
              if (_viewModel.isLoading)
                Positioned.fill(
                  child: AbsorbPointer(
                  child: Container(
                    color: AppColors.black.withValues(alpha: 0.35),
                    child: const LoadingIndicator(message: 'Loading summary...'),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildSummaryContent() {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Left Side - 25% width: Codes, E&Q/License, and Map Widget
        Expanded(
          flex: 1,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Codes Card
              ListCardWidget(
                title: 'Codes',
                headerIconAsset: AppAssets.summaryCodeIcon,
                headerIconSize: AppDimensions.iconSize24(context) * 1.15,
                headerIconHeight: AppDimensions.iconSize24(context) * 1.25,
                headerIconStickerMode: false,
                headerIconBoldMode: true,
                headerIconFit: BoxFit.fill,
                structuredItems: _viewModel.agentGroupCode.isNotEmpty
                    ? [
                        ListCardItem(
                          key: 'Group',
                          value: _viewModel.agentGroupCode,
                        ),
                      ]
                    : null,
                showEditIcon: false,
                headerRightValue: _viewModel.agentCode.isNotEmpty ? _viewModel.agentCode : null,
              ),
              SizedBox(height: AppDimensions.spaceMd(context)),
              // E&O/License Card
              GestureDetector(
                key: _eoLicenseCardKey,
                onTap: () {
                  EOLicenseModalWidget.show(
                    context: context,
                    licenseName: _viewModel.eoLicenseName,
                    expDate: _viewModel.eoLicenseDate,
                    limit: _viewModel.eoLicenseLimit,
                    anchorKey: _eoLicenseCardKey,
                    chevronKey: _eoChevronIconKey,
                  );
                },
                child: ListCardWidget(
                  title: 'E&O/ License',
                  headerIconAsset: AppAssets.summaryEAndOLicenseIcon,
                  headerIconSize: AppDimensions.iconSize24(context) * 1.0,
                  headerIconHeight: AppDimensions.iconSize24(context) * 1.45,
                  headerIconStickerMode: false,
                  headerIconBoldMode: true,
                  headerIconFit: BoxFit.fill,
                  structuredItems: _viewModel.eoLicenseDate.isNotEmpty
                      ? [
                          ListCardItem(
                            key: 'E&O',
                            value: _viewModel.eoLicenseDate,
                            icon: Icons.chevron_right,
                          ),
                        ]
                      : null,
                  showEditIcon: false,
                  getItemIconKey: (index) => index == 0 ? _eoChevronIconKey : null,
                ),
              ),
              SizedBox(height: AppDimensions.spaceMd(context)),
              // Physical Address Card with Map Widget
              Expanded(
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    return Container(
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
                          // Header for Physical Address
                          Container(
                            padding: AppDimensions.padding8(context),
                            decoration: BoxDecoration(
                              color: AppColors.gradientBlueStart,
                              borderRadius: BorderRadius.only(
                                topLeft: Radius.circular(
                                  AppDimensions.radius12(context),
                                ),
                                topRight: Radius.circular(
                                  AppDimensions.radius12(context),
                                ),
                              ),
                            ),
                            child: Row(
                              children: [
                                _SummaryHeaderIcon(
                                  asset: AppAssets.summaryPhysicalAddressIcon,
                                  size: AppDimensions.iconSize24(context) * 1.35,
                                  height: AppDimensions.iconSize24(context) * 1.1,
                                  fit: BoxFit.fill,
                                ),
                                SizedBox(width: AppDimensions.spaceSm(context)),
                                Text(
                                  'Physical Address',
                                  style: TextStyle(
                                    fontSize: AppDimensions.fontSize16(context),
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.white,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // Map Widget
                          Expanded(
                            child: ClipRRect(
                              borderRadius: BorderRadius.only(
                                bottomLeft: Radius.circular(
                                  AppDimensions.radius12(context),
                                ),
                                bottomRight: Radius.circular(
                                  AppDimensions.radius12(context),
                                ),
                              ),
                               child: MapWidget(
                                 key: ValueKey('map_${_viewModel.agentCode}'),
                                 apiKey: 'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8',
                                 defaultLatitude: _viewModel.agentLatitudeDouble ?? 25.7617,
                                 defaultLongitude: _viewModel.agentLongitudeDouble ?? -80.1918,
                                 defaultZoom: 18,
                                 width: constraints.maxWidth,
                                 mapType: 'satellite',
                                 fitBounds: false,
                                 agents: _viewModel.cachedAgentMapModel != null 
                                     ? [_viewModel.cachedAgentMapModel!] 
                                     : null,
                                 onSmsClick: (agentName, agentAddress, agentNumber) {
                                   _handleSmsClick(context, agentName, agentAddress, agentNumber);
                                 },
                                 onEmailClick: (agentName, agentNumber) {
                                   _handleEmailClick(context, agentName);
                                 },
                               ),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        SizedBox(width: AppDimensions.spaceMd(context)),
        // Right Side: Agent Info Card (full width), then Performance Metrics and List Cards (75% width)
        Expanded(
          flex: 3,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Agent Information Card - Full width
              AgentInfoCard(
                agentName: _viewModel.agentName.isNotEmpty 
                    ? _viewModel.agentName 
                    : 'Loading...',
                agentInitial: _viewModel.agentInitial.isNotEmpty 
                    ? _viewModel.agentInitial 
                    : '?',
                status: _viewModel.agentStatus,
                email: _viewModel.agentEmail.isNotEmpty 
                    ? _viewModel.agentEmail 
                    : 'Loading...',
                isEmailValid: _viewModel.isEmailValid,
                phone: _viewModel.agentPhone,
                beneficiaryInfo: _viewModel.agentRep.isNotEmpty 
                    ? _viewModel.agentRep 
                    : 'N/A',
                hours: _viewModel.agentStoreHours.isNotEmpty 
                    ? _viewModel.agentStoreHours 
                    : 'Loading...',
                isStoreHoursValid: _viewModel.isStoreHoursValid,
                lastVisit: _viewModel.lastVisit,
                lastVisitColor: _viewModel.lastVisitColor,
                avgNewBusinessPerMonth: _viewModel.agentPremVol,
                isPremVolValid: _viewModel.isPremVolValid,
                contractStatus: _viewModel.agentContractStatus.isNotEmpty 
                    ? _viewModel.agentContractStatus 
                    : 'NO',
                isContractStatusValid: _viewModel.isContractStatusValid,
                isCheckedIn: _viewModel.isCheckedIn,
                onCheckInToggle: (value) async {
                  // Manual check-in/check-out via toggle button
                  if (value) {
                    // Toggle is ON - perform check-in
                    // manualCheckIn will validate conditions and show error modal if validation fails
                    // The toggle state will automatically update via isCheckedIn getter after successful check-in
                    await _viewModel.manualCheckIn();
                  } else {
                    // Toggle is OFF - perform check-out
                    await _viewModel.manualCheckOut();
                  }
                },
                editButtonKey: _editButtonKey,
                onRefresh: () async {
                  await _viewModel.refreshAgentData();
                },
                onStatistics: () async {
                  await _openStatisticsUrl(context);
                },
                onEdit: () {
                  AgentEditModalWidget.show(
                    context: context,
                    editButtonKey: _editButtonKey,
                    initialEmail: _viewModel.getRawEmail(),
                    initialPhone: _viewModel.getRawPhone(),
                    initialAvgNB: _viewModel.getRawPremVol(),
                    initialHours: _viewModel.getRawHours(),
                    onUpdate: (email, phone, premVolume, hours) async {
                      await _viewModel.updateAgentInfo(
                        email: email,
                        phone: phone,
                        premVolume: premVolume,
                        hours: hours,
                      );
                    },
                  );
                },
              ),
              SizedBox(height: AppDimensions.spaceMd(context)),
              // Bottom Row: Performance Metrics (left) and List Cards (right)
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Performance Metrics Widget - Left side
                    Expanded(
                      child: PerformanceMetricsCard(
                        // Monthly data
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
                        // YTD data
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
                        // ITD data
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
                        metricsCardButtonMethod: () {
                          // Show Notes screen within layout
                          widget.onShowNotes?.call();
                        },
                        screenType: 'summary',
                        onDrilldownClick: (dataType, viewLevel, anchorKey) {
                          _viewModel.showDrilldownData(
                            context,
                            dataType,
                            viewLevel,
                            anchorKey,
                          );
                        },
                      ),
                    ),
                    SizedBox(width: AppDimensions.spaceMd(context)),
                    // List Cards - Right side (Rater, Competitors, Contacts)
                    SizedBox(
                      width: AppDimensions.width300(context),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.max,
                        children: [
                          // Rater Card
                          ListCardWidget(
                            title: 'Rater',
                            headerIconAsset: AppAssets.summaryRaterIcon,
                            headerIconSize: AppDimensions.iconSize24(context) * 1.55,
                            headerIconHeight: AppDimensions.iconSize24(context) * 1.1,
                            headerIconStickerMode: false,
                            headerIconBoldMode: true,
                            headerIconFit: BoxFit.fill,
                            items: _viewModel.rater,
                            showEditIcon: true,
                            editIconKey: _raterEditIconKey,
                            onEdit: () {
                              final currentRater = _viewModel.getCurrentRater();
                              RaterCompetitorsModalWidget.show(
                                context: context,
                                type: RaterCompetitorsModalType.rater,
                                editIconKey: _raterEditIconKey,
                                currentRater: currentRater,
                                onUpdate: (selectedRater, _) async {
                                  if (selectedRater != null) {
                                    await _viewModel.updateRater(selectedRater);
                                  }
                                },
                              );
                            },
                          ),
                          SizedBox(height: AppDimensions.spaceMd(context)),
                          // Competitors Card
                          ListCardWidget(
                            title: 'Competitors',
                            headerIcon: Icons.my_location_outlined,
                            items: _viewModel.competitors,
                            showEditIcon: true,
                            editIconKey: _competitorsEditIconKey,
                            onEdit: () {
                              final allCompetitors = _viewModel.getAllCompetitors();
                              RaterCompetitorsModalWidget.show(
                                context: context,
                                type: RaterCompetitorsModalType.competitors,
                                editIconKey: _competitorsEditIconKey,
                                competitors: allCompetitors,
                                onUpdate: (_, selectedCompetitors) async {
                                  if (selectedCompetitors != null) {
                                    await _viewModel.updateCompetitors(selectedCompetitors);
                                  }
                                },
                              );
                            },
                          ),
                          SizedBox(height: AppDimensions.spaceMd(context)),
                          // Contacts Card - Expanded to fill remaining space
                          Expanded(
                            child: ListCardWidget(
                              title: 'Contacts',
                              headerIconAsset: AppAssets.summaryContactsIcon,
                              headerIconSize: AppDimensions.iconSize24(context) * 1.4,
                              headerIconHeight: AppDimensions.iconSize24(context) * 1.4,
                              headerIconStickerMode: false,
                              headerIconBoldMode: true,
                              // headerIconFit: BoxFit.cover,
                              items: _viewModel.contacts,
                              showEditIcon: false,
                              showItemEditIcons: true,
                              maxHeight: null, // Allow flexible height to fill available space
                              getItemEditIconKey: (index) {
                                // Ensure we have a key for this contact index
                                if (!_contactEditIconKeys.containsKey(index)) {
                                  _contactEditIconKeys[index] = GlobalKey();
                                }
                                return _contactEditIconKeys[index];
                              },
                              onItemEmail: (index) {
                                final contactData = _viewModel.getContactByDisplayIndex(index);
                                if (contactData != null) {
                                  _handleEmailClick(
                                    context,
                                    '',
                                    toEmailOverride: contactData.email,
                                  );
                                }
                              },
                              onItemEdit: (index) {
                                final contactData = _viewModel.getContactByDisplayIndex(index);
                                if (contactData != null) {
                                  ContactEditModalWidget.show(
                                    context: context,
                                    editIconKey: _contactEditIconKeys[index],
                                    contactData: contactData,
                                    onUpdate: (updatedData) async {
                                      await _viewModel.updateContact(updatedData);
                                    },
                                    onDelete: (contactIndex) async {
                                      await _viewModel.deleteContact(contactIndex);
                                    },
                                  );
                                }
                              },
                            ),
                          ),
                        ],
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

  /// Open Statistics URL in external browser
  Future<void> _openStatisticsUrl(BuildContext context) async {
    try {
      // Get agent number from view model
      String agentNumber = _viewModel.agentCode;
      
      // If agent code is empty, try to get from lastPlaceViewedID
      if (agentNumber.isEmpty) {
        final storageService = getIt<StorageService>();
        final lastPlaceViewedID = storageService.getString('lastPlaceViewedID');
        if (lastPlaceViewedID != null && lastPlaceViewedID.isNotEmpty) {
          // Extract agent number (part before the colon)
          if (lastPlaceViewedID.contains(':')) {
            agentNumber = lastPlaceViewedID.split(':').first;
          } else {
            agentNumber = lastPlaceViewedID.trim();
          }
        }
      }
      
      if (agentNumber.isEmpty) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Error: Agent number not found'),
              duration: Duration(seconds: 2),
            ),
          );
        }
        return;
      }
      
      // Construct the URL
      final url = ApiEndpoints.agentSummaryWebView(agentNumber);
      final uri = Uri.parse(url);
      
      // Check if URL can be launched
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
        print('Opened Statistics URL: $url');
      } else {
        throw Exception('Could not launch $url');
      }
    } catch (e) {
      print('Error opening Statistics URL: $e');
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error: Failed to open statistics page - $e'),
            duration: const Duration(seconds: 2),
          ),
        );
      }
    }
  }

  /// Build just the body content (without header) - used by MainLayout
  Widget buildBody() {
    return Padding(
              padding: AppDimensions.padding16(context),
              child: _buildSummaryContent(),
    );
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

  /// Handle Email icon click from map — opens draft modal, then mailto
  Future<void> _handleEmailClick(
    BuildContext context,
    String agentName, {
    String? toEmailOverride,
  }) async {
    final fromEmail = (_emailService.getSenderEmail() ?? '').trim();
    final toEmail = (toEmailOverride ?? _viewModel.agentEmail).trim();
    // final toEmail = 'joe_f@trigent.com';
    final isFromValid = _emailService.isEmailValid(fromEmail);
    final isToValid = _emailService.isEmailValid(toEmail);


    final result = await EmailDraftModal.show(
      context: context,
      fromEmail: fromEmail,
      toEmail: toEmail,
      mergeFields: _viewModel.emailMergeFields,
      isFromEmailValid: isFromValid,
      isToEmailValid: isToValid,
    );

    if (result == null || !mounted) return;

    // Blocking spinner so the user can't act while the mail app/browser opens
    final navigator = Navigator.of(this.context, rootNavigator: true);
    showDialog<void>(
      context: this.context,
      barrierDismissible: false,
      barrierColor: Colors.black38,
      useRootNavigator: true,
      builder: (_) => PopScope(
        canPop: false,
        child: Center(
          child: Container(
            width: 64,
            height: 64,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const CircularProgressIndicator(
              strokeWidth: 3,
              color: AppColors.primaryBlue,
            ),
          ),
        ),
      ),
    );
    // Let the spinner paint before the launch work starts
    await WidgetsBinding.instance.endOfFrame;

    bool launched = false;
    try {
      launched = await _emailService.openMailDraft(
        toEmail: toEmail,
        subject: result.subject,
        body: result.body,
      );
    } finally {
      navigator.pop();
    }

    if (!mounted) return;

    if (!launched) {
      ScaffoldMessenger.of(this.context).showSnackBar(
        const SnackBar(
          backgroundColor: AppColors.error,
          content: Text(
            'Could not open Outlook or Chrome. Please install a mail app or Chrome and try again.',
          ),
          duration: Duration(seconds: 3),
        ),
      );
    }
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

/// White-tinted header icon for Physical Address (matches ListCardWidget style).
class _SummaryHeaderIcon extends StatelessWidget {
  final String asset;
  final double size;
  final double height;
  final BoxFit fit;

  const _SummaryHeaderIcon({
    required this.asset,
    required this.size,
    required this.height,
    this.fit = BoxFit.contain,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: height,
      child: ColorFiltered(
        colorFilter: const ColorFilter.mode(
          AppColors.white,
          BlendMode.srcIn,
        ),
        child: Image.asset(
          asset,
          width: size,
          height: height,
          fit: fit,
          filterQuality: FilterQuality.high,
          errorBuilder: (_, __, ___) => Icon(
            Icons.image_not_supported,
            size: size,
            color: AppColors.white,
          ),
        ),
      ),
    );
  }
}
