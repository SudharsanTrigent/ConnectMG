import 'dart:async';

import 'package:dash/presentation/screens/call_plan/call_plan_tab_container.dart';
import 'package:flutter/material.dart';
import 'package:window_manager/window_manager.dart';

import '../../core/constants/app_colors.dart';
import '../../core/themes/app_dimensions.dart';
import '../../core/services/dependency_injection.dart';
import '../../core/services/storage_service.dart';
import '../view_models/agent_search_view_model.dart';
import '../view_models/home_view_model.dart';
import '../view_models/summary_view_model.dart';
import '../view_models/notes_view_model.dart';
import '../view_models/call_plan_screen_view_model.dart';
import '../view_models/call_plan_view_model.dart';
import '../widgets/common/custom_header.dart';
import '../widgets/common/main_layout_tab_switcher.dart';
import '../widgets/common/checkin_error_modal_widget.dart';
import '../widgets/common/mobile_number_modal.dart';
import '../widgets/common/user_email_modal.dart';
import '../widgets/common/loading_indicator.dart';
import '../../core/services/user_data_service.dart';
import 'home/home_screen.dart';
import 'notes/notes_screen.dart';
import 'prospects/prospects_screen.dart';
import 'summary/summary_screen.dart';

/// Main layout that contains the persistent header and switches content
class MainLayout extends StatefulWidget {
  final int initialTabIndex;
  final bool showNotes;

  const MainLayout({
    super.key,
    this.initialTabIndex = 0,
    this.showNotes = false,
  });

  @override
  State<MainLayout> createState() => _MainLayoutState();
}

class _MainLayoutState extends State<MainLayout> {
  late int _selectedTabIndex;
  late final AgentSearchViewModel _searchViewModel;
  late final StorageService _storageService;
  bool _showNotes = false;
  bool _hasCheckedMobileNumber = false;
  bool _hasCheckedUserEmail = false;

  /// Key for the Call Plan tab's nested Navigator. Used to pop to main call plan list when user clicks Call Plan tab while already on a sub-screen.
  final GlobalKey<NavigatorState> _callPlanNavigatorKey = GlobalKey<NavigatorState>();

  // Keep references to view models to call onScreenLoad when tabs change
  late final HomeViewModel _homeViewModel;
  late final SummaryViewModel _summaryViewModel;
  late final NotesViewModel _notesViewModel;
  late final CallPlanViewModel _callPlanViewModel;

  @override
  void initState() {
    super.initState();
    _selectedTabIndex = widget.initialTabIndex;
    _showNotes = widget.showNotes;
    _searchViewModel = getIt<AgentSearchViewModel>();
    _storageService = getIt<StorageService>();
    
    // Initialize view models
    _homeViewModel = getIt<HomeViewModel>();
    _summaryViewModel = getIt<SummaryViewModel>();
    _notesViewModel = getIt<NotesViewModel>();
    _callPlanViewModel = getIt<CallPlanViewModel>();
    
    // Set up error callback for check-in errors
    _summaryViewModel.onCheckInError = (errorMessage) {
      if (mounted) {
        CheckInErrorModalWidget.show(
          context: context,
          errorMessage: errorMessage,
        );
      }
    };
    
    // Set up success callback for check-in/check-out success
    _summaryViewModel.onCheckInSuccess = (message) {
      if (mounted) {
        CheckInErrorModalWidget.showSuccess(
          context: context,
          message: message,
        );
      }
    };
    
    // Set up error callback for check-in errors
    _summaryViewModel.onCheckInError = (errorMessage) {
      if (mounted) {
        CheckInErrorModalWidget.show(
          context: context,
          errorMessage: errorMessage,
        );
      }
    };
    
    // Set up success callback for check-in/check-out success
    _summaryViewModel.onCheckInSuccess = (message) {
      if (mounted) {
        CheckInErrorModalWidget.showSuccess(
          context: context,
          message: message,
        );
      }
    };
    
    // Listen to SummaryViewModel changes to reset notes counter when user checks out
    _summaryViewModel.addListener(_onSummaryViewModelChanged);
    
    _setupWindow();
    
    // Delay onScreenLoad to avoid setState during build
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _loadScreenForTab(_selectedTabIndex);
        // Check for mobile number only if initial tab is Home (index 0) and only once
        if (_selectedTabIndex == 0 && !_hasCheckedMobileNumber) {
          _checkMobileNumberAndEmail();
        }
      }
    });
  }

  /// Check if mobile number / email exist and show modals if not (only after login on home tab)
  Future<void> _checkMobileNumberAndEmail() async {
    // Only check once per MainLayout instance
    if (_hasCheckedMobileNumber) return;
    _hasCheckedMobileNumber = true;
    
    // Add a small delay to ensure the screen is fully rendered
    await Future.delayed(const Duration(milliseconds: 500));
    
    if (!mounted) return;
    
    final mobileNumber = _storageService.getMobileNumber();
    if (mobileNumber == null || mobileNumber.isEmpty) {
      // Show mobile number modal on home screen
      final result = await MobileNumberModal.show(context: context);
      if (result != null && result.isNotEmpty && mounted) {
        // Save mobile number
        await _storageService.saveMobileNumber(result);
      }
    }

    if (!mounted) return;
    await _checkUserEmail();
  }

  /// Prompt for user email if missing (used for mailto drafts)
  Future<void> _checkUserEmail() async {
    if (_hasCheckedUserEmail) return;
    _hasCheckedUserEmail = true;

    if (!mounted) return;

    final storedEmail = _storageService.getUserEmail();
    if (storedEmail != null && storedEmail.trim().isNotEmpty) {
      return;
    }

    // Fallback: seed from login user_data if present
    final userDataEmail = getIt<UserDataService>().getUserData()?.email;
    if (userDataEmail != null && userDataEmail.trim().isNotEmpty) {
      await _storageService.saveUserEmail(userDataEmail.trim());
      return;
    }

    final result = await UserEmailModal.show(context: context);
    if (result != null && result.isNotEmpty && mounted) {
      await _storageService.saveUserEmail(result);
    }
  }

  /// Listen to SummaryViewModel changes to reset notes counter when user checks out
  void _onSummaryViewModelChanged() {
    // Reset notes counter when user is no longer checked in
    if (!_summaryViewModel.isCheckedIn && _notesViewModel.notesAddedWhileCheckedIn > 0) {
      _notesViewModel.resetNotesAddedWhileCheckedIn();
      print('MainLayout: User checked out, resetting notes counter');
    }
  }

  Future<void> _setupWindow() async {
    await windowManager.setMaximizable(true);
  }

  /// Load screen data when tab becomes visible
  void _loadScreenForTab(int index) {
    if (index == 0) {
      // Home tab
      _homeViewModel.onScreenLoad();
      // Stop summary timer when switching away from summary
      print('MainLayout: Switching to Home tab, stopping check-in timer');
      _summaryViewModel.stopAutoCheckInTimer();
    } else if (index == 1) {
      // Prospects tab - stop summary timer when switching away
      print('MainLayout: Switching to Prospects tab, stopping check-in timer');
      _summaryViewModel.stopAutoCheckInTimer();
    } else if (index == 2) {
      // Call Plan tab — refresh plans whenever the tab becomes active
      print('MainLayout: Switching to Call Plan tab, stopping check-in timer');
      _summaryViewModel.stopAutoCheckInTimer();
      unawaited(getIt<CallPlanScreenViewModel>().loadCallPlans());
    } else if (index == 3) {
      // Summary tab
      _summaryViewModel.onScreenLoad();
      // Start auto check-in timer when summary tab is active
      print('MainLayout: Summary tab active, starting check-in timer');
      _summaryViewModel.startAutoCheckInTimer();
    }
  }

  void _handleTabSelected(int index) async {
    // If currently showing notes and switching to a different tab, check for checkout confirmation
    if (_showNotes && index != 3) {
      final shouldProceed = await _checkCheckoutBeforeNavigation();
      if (!shouldProceed) {
        // User cancelled, don't switch tabs
        return;
      }
    }

    // Call Plan tab: if already on Call Plan, clicking it again pops to main call plan list (no sub-pages have back button).
    // If on another tab (e.g. Summary), switching to Call Plan shows the last active call plan sub-screen (stack is preserved).
    if (index == 2 && _selectedTabIndex == 2) {
      _callPlanNavigatorKey.currentState?.popUntil((route) => route.isFirst);
      return;
    }

    setState(() {
      _selectedTabIndex = index;
      // If switching tabs, hide notes
      if (_selectedTabIndex != 3) {
        _showNotes = false;
      }
    });

    // Load data for the newly selected tab
    _loadScreenForTab(index);

    // If summary tab is selected, ensure timer is started
    if (index == 3 && !_showNotes) {
      print('MainLayout: Summary tab selected, ensuring timer is started');
      _summaryViewModel.startAutoCheckInTimer();
    }
  }

  void _showNotesScreen() {
    setState(() {
      _showNotes = true;
      _selectedTabIndex = 3; // Keep Summary tab active
    });
    
    // Stop timer when showing notes (summary screen is not visible)
    _summaryViewModel.stopAutoCheckInTimer();
    
    // Always reload notes screen data when showing notes
    // This ensures stored local notes are loaded
    _notesViewModel.onScreenLoad();
  }

  void _hideNotesScreen() async {
    // Check for checkout confirmation before hiding notes screen
    final shouldProceed = await _checkCheckoutBeforeNavigation();
    if (!shouldProceed) {
      // User cancelled, don't hide notes screen
      return;
    }
    
    setState(() {
      _showNotes = false;
    });
    
    // Reload summary screen data when hiding notes
    _summaryViewModel.onScreenLoad();
    // Start timer when returning to summary from notes
    // Ensure timer is always running when summary screen is visible
    _summaryViewModel.startAutoCheckInTimer();
  }
  
  /// Check if checkout confirmation is needed before navigation
  /// Returns true if navigation should proceed, false if cancelled
  Future<bool> _checkCheckoutBeforeNavigation() async {
    // Only show confirmation if user is checked in and has added notes
    if (!_summaryViewModel.isCheckedIn || _notesViewModel.notesAddedWhileCheckedIn == 0) {
      return true; // No need to show confirmation, proceed with navigation
    }
    
    bool? shouldCheckout = false;
    
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          ),
          title: Text(
            'Check Out',
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          content: Text(
            'Would you like to check out now ?',
            style: TextStyle(
              fontSize: AppDimensions.fontSize12(context),
              color: AppColors.textSecondary,
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
                // Reset the counter even on cancel since we've shown the popup
                _notesViewModel.resetNotesAddedWhileCheckedIn();
              },
              style: TextButton.styleFrom(
                foregroundColor: AppColors.textSecondary,
                backgroundColor: AppColors.backgroundLight,
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                  vertical: AppDimensions.spaceSm(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(
                    AppDimensions.radius6(context),
                  ),
                ),
              ),
              child: Text(
                'Cancel',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            TextButton(
              onPressed: () async {
                Navigator.of(context).pop();
                // User confirmed - perform checkout
                shouldCheckout = true;
                await _summaryViewModel.manualCheckOut();
                // Reset the counter after checkout
                _notesViewModel.resetNotesAddedWhileCheckedIn();
              },
              style: TextButton.styleFrom(
                foregroundColor: AppColors.white,
                backgroundColor: AppColors.deleteAllButton,
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                  vertical: AppDimensions.spaceSm(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(
                    AppDimensions.radius6(context),
                  ),
                ),
              ),
              child: Text(
                'Confirm',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        );
      },
    );
    
    // Navigation proceeds regardless of checkout choice
    return true;
  }

  @override
  void dispose() {
    // Remove listener
    _summaryViewModel.removeListener(_onSummaryViewModelChanged);
    // Stop auto check-in timer when MainLayout is disposed
    _summaryViewModel.stopAutoCheckInTimer();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // CRITICAL: Ensure timer is ALWAYS running when Summary tab is active
    // This runs REGARDLESS of any condition - agent switch, screen rebuild, etc.
    // Check every time build() is called if Summary tab is active
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _selectedTabIndex == 3 && !_showNotes) {
        print('MainLayout: build() - Summary tab is active, ensuring timer is running (regardless of conditions)');
        _summaryViewModel.startAutoCheckInTimer();
      }
    });
    
    return MainLayoutTabSwitcher(
      switchMainTab: _handleTabSelected,
      child: Scaffold(
        backgroundColor: AppColors.background,
        body: ListenableBuilder(
          listenable: Listenable.merge([_summaryViewModel, _callPlanViewModel]),
          builder: (context, child) {
            return Stack(
              children: [
                Column(
                  children: [
                    // Persistent Header
                    CustomHeader(
                      selectedTabIndex: _selectedTabIndex,
                      onTabSelected: _handleTabSelected,
                      searchViewModel: _searchViewModel,
                    ),
                    // Content Area - Only this part changes
                    Expanded(
                      child: _showNotes
                          ? NotesScreen(
                              showHeader: false,
                              onBack: _hideNotesScreen,
                            )
                          : IndexedStack(
                              index: _selectedTabIndex,
                              children: [
                                HomeScreen(showHeader: false), // Index 0 - Home
                                ProspectsScreen(showHeader: false), // Index 1 - Prospects
                                CallPlanTabContainer(navigatorKey: _callPlanNavigatorKey), // Index 2 - Call Plan (nested Navigator)
                                SummaryScreen(
                                  showHeader: false,
                                  onShowNotes: _showNotesScreen,
                                ), // Index 3 - Summary
                              ],
                            ),
                    ),
                  ],
                ),
                // Loading overlay covering entire screen including header for call plan
                if (_callPlanViewModel.isLoading && _selectedTabIndex == 0)
                Positioned.fill(
                  child: AbsorbPointer(
                    child: Container(
                      color: AppColors.black.withValues(alpha: 0.35),
                      child: const Center(
                        child: LoadingIndicator(message: 'Loading call plan...'),
                      ),
                    ),
                  ),
                ),
                // Loading overlay covering entire screen including header for summary
                if (_summaryViewModel.isLoading && _selectedTabIndex == 3)
                Positioned.fill(
                  child: AbsorbPointer(
                    child: Container(
                      color: AppColors.black.withValues(alpha: 0.35),
                      child: const Center(
                        child: LoadingIndicator(message: 'Loading summary...'),
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
