import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:get_it/get_it.dart';

import '../../../core/constants/app_assets.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/storage_service.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../../core/themes/text_styles.dart';
import '../../models/agent_search_item.dart';
import '../../routes/route_names.dart';
import '../../view_models/agent_search_view_model.dart';
import '../../view_models/profile_view_model.dart';
import 'agency_search_results.dart';
import 'custom_text.dart';
import 'profile_modal.dart';

/// Navigation item data model
class NavItem {
  final String label;
  final FaIconData? icon;
  final String? iconPath;
  final String? iconPathActive;
  final int tabIndex; // Map to existing tab index system

  const NavItem({
    required this.label,
    this.icon,
    this.iconPath,
    this.iconPathActive,
    required this.tabIndex,
  });
}

class CustomHeader extends StatefulWidget {
  final int selectedTabIndex;
  final Function(int) onTabSelected;
  final AgentSearchViewModel searchViewModel;
  final String? titleOverride;

  const CustomHeader({
    super.key,
    required this.selectedTabIndex,
    required this.onTabSelected,
    required this.searchViewModel,
    this.titleOverride,
  });

  @override
  State<CustomHeader> createState() => _CustomHeaderState();
}

class _CustomHeaderState extends State<CustomHeader> {
  OverlayEntry? _overlayEntry;
  OverlayEntry? _profileOverlayEntry;
  OverlayState? _profileOverlayState; // Track which overlay the entry is in
  final TextEditingController _searchController = TextEditingController();
  final ValueNotifier<bool> _hasSearchText = ValueNotifier<bool>(false);
  String _lastSearchQuery = '';
  final LayerLink _profileLayerLink = LayerLink();
  final LayerLink _searchLayerLink = LayerLink();
  late final ProfileViewModel _profileViewModel;
  late final StorageService _storageService;
  
  static const String _lastPlaceViewedIDKey = 'lastPlaceViewedID';

  // Navigation items matching the new design
  static const List<NavItem> navItems = [
    NavItem(
      label: 'Home',
      icon: FontAwesomeIcons.house,
      tabIndex: 0,
    ),
    // NavItem(
    //   label: 'My Agents',
    //   iconPath: AppAssets.iconAgents,
    //   iconPathActive: AppAssets.iconAgentsActive,
    //   tabIndex: 0, // Map to Home for now
    // ),
    NavItem(
      label: 'Prospects',
      iconPath: AppAssets.iconProspects,
      iconPathActive: AppAssets.iconProspectsActive,
      tabIndex: 1, // Map to Prospects
    ),
    NavItem(
      label: 'Call Plan',
      icon: FontAwesomeIcons.list,
      tabIndex: 2, // Map to Call Plan
    ),
    NavItem(
      label: 'Summary',
      icon: FontAwesomeIcons.circleInfo,
      tabIndex: 3, // Map to Summary
    ),
  ];

  @override
  void initState() {
    super.initState();
    _profileViewModel = GetIt.instance<ProfileViewModel>();
    _storageService = GetIt.instance<StorageService>();
    _searchController.addListener(() {
      _hasSearchText.value = _searchController.text.isNotEmpty;
    });
  }

  @override
  void dispose() {
    _hideSearchResults();
    _hideProfileModal();
    _searchController.dispose();
    _hasSearchText.dispose();
    super.dispose();
  }

  void _hideSearchResults() {
    if (_overlayEntry != null) {
      try {
        _overlayEntry!.remove();
      } catch (e) {
        print(' CustomHeader: Error removing search overlay: $e');
      }
      _overlayEntry = null;
    }
  }

  void _hideProfileModal() {
    if (_profileOverlayEntry != null) {
      try {
        // Try to remove the entry - it will only work if it's actually in an overlay
        _profileOverlayEntry!.remove();
      } catch (e) {
        // Entry might already be removed or not in overlay - that's fine
        // Only log if it's not the expected "not in overlay" error
        if (!e.toString().contains('_overlay != null')) {
          print(' CustomHeader: Error removing profile overlay: $e');
        }
      }
    }
    // Always clear references
    _profileOverlayEntry = null;
    _profileOverlayState = null;
  }

  void _showProfileModal(BuildContext context) {
    if (!mounted) return;
    
    // If modal is already showing, don't create another one
    if (_profileOverlayEntry != null) {
      return;
    }
    
    // Hide any existing modal first (should be null, but just in case)
    _hideProfileModal();

    // Try to get overlay immediately
    OverlayState? overlay;
    try {
      final navigator = Navigator.of(context, rootNavigator: false);
      overlay = navigator.overlay;
    } catch (e) {
      // Navigator overlay not available, try Overlay.of
      try {
        overlay = Overlay.of(context, rootOverlay: false);
      } catch (e2) {
        // If overlay is not available, use post-frame callback as fallback
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || _profileOverlayEntry != null) return;
          _tryShowProfileModal(context);
        });
        return;
      }
    }
    
    if (overlay == null || !mounted) {
      // Fallback to post-frame callback
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || _profileOverlayEntry != null) return;
        _tryShowProfileModal(context);
      });
      return;
    }

    // Create and insert overlay entry immediately
    _createAndInsertProfileModal(context, overlay);
  }

  void _tryShowProfileModal(BuildContext context) {
    if (!mounted || _profileOverlayEntry != null) return;
    
    OverlayState? overlay;
    try {
      final navigator = Navigator.of(context, rootNavigator: false);
      overlay = navigator.overlay;
    } catch (e) {
      try {
        overlay = Overlay.of(context, rootOverlay: false);
      } catch (e2) {
        print('⚠️ CustomHeader: Error getting Overlay: $e2');
        return;
      }
    }
    
    if (overlay == null || !mounted) {
      print(' CustomHeader: Overlay is null or widget not mounted, cannot show profile modal');
      return;
    }

    _createAndInsertProfileModal(context, overlay);
  }

  void _createAndInsertProfileModal(BuildContext context, OverlayState overlay) {
    if (!mounted || _profileOverlayEntry != null) return;

    // Create the overlay entry
    _profileOverlayEntry = OverlayEntry(
      builder: (overlayContext) => Stack(
        children: [
          // Backdrop to close on outside tap
          Positioned.fill(
            child: GestureDetector(
              onTap: _hideProfileModal,
              child: Container(color: Colors.transparent),
            ),
          ),
          // Profile modal positioned below the avatar using CompositedTransformFollower
          CompositedTransformFollower(
            link: _profileLayerLink,
            showWhenUnlinked: false,
            offset: const Offset(0, 8), // 8px below the avatar
            targetAnchor: Alignment.bottomRight,
            followerAnchor: Alignment.topRight,
            child: ProfileModal(
              userName: _profileViewModel.userName,
              userEmail: _profileViewModel.userEmail,
              userInitials: _profileViewModel.userInitials,
              mobileNumber: _profileViewModel.mobileNumber,
              onLogout: () => _handleLogout(context),
              onMobileNumberUpdated: (String mobileNumber) async {
                // Update mobile number
                await _profileViewModel.updateMobileNumber(mobileNumber);
                // Refresh the profile modal to show updated number
                if (mounted) {
                  _hideProfileModal();
                  _showProfileModal(context);
                }
              },
              onUserEmailUpdated: (String email) async {
                await _profileViewModel.updateUserEmail(email);
                if (mounted) {
                  _hideProfileModal();
                  _showProfileModal(context);
                }
              },
            ),
          ),
        ],
      ),
    );

    try {
      if (_profileOverlayEntry != null) {
        overlay.insert(_profileOverlayEntry!);
        _profileOverlayState = overlay; // Track which overlay we inserted into
      }
    } catch (e) {
      // If it's the "already present" error, the entry is already shown - that's fine
      if (e.toString().contains('already present')) {
        _profileOverlayState = overlay;
        // Don't clear the entry since it's already in the overlay
      } else {
        print('⚠️ CustomHeader: Error inserting overlay entry: $e');
        _profileOverlayEntry = null;
        _profileOverlayState = null;
      }
    }
  }

  Future<void> _handleLogout(BuildContext context) async {
    _hideProfileModal();
    await _profileViewModel.logout();
    if (context.mounted) {
      Navigator.of(context).pushNamedAndRemoveUntil(
        RouteNames.login,
        (route) => false,
      );
    }
  }

  void _showSearchResults(
    BuildContext context,
    List<AgentSearchItem> agencies,
  ) {
    _hideSearchResults();
    
    if (agencies.isEmpty) return;

    _overlayEntry = OverlayEntry(
      builder: (context) => Stack(
        children: [
          // Backdrop to close on outside tap
          Positioned.fill(
            child: GestureDetector(
              onTap: _hideSearchResults,
              child: Container(color: Colors.transparent),
            ),
          ),
          // Search results positioned below the search field using CompositedTransformFollower
          CompositedTransformFollower(
            link: _searchLayerLink,
            showWhenUnlinked: false,
            offset: const Offset(0, 8), // 8px below the search field
            targetAnchor: Alignment.bottomRight,
            followerAnchor: Alignment.topRight,
            child: Material(
              color: Colors.transparent,
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: AppDimensions.spaceXl(context) * 12,
                ),
                child: AgencySearchResults(
                  agencies: agencies,
                  onAgentTap: (agent) => _handleAgentTap(context, agent),
                ),
              ),
            ),
          ),
        ],
      ),
    );

    Overlay.of(context).insert(_overlayEntry!);
  }

  void _showSearchLoading(BuildContext context) {
    _hideSearchResults();

    _overlayEntry = OverlayEntry(
      builder: (context) => Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              onTap: _hideSearchResults,
              child: Container(color: Colors.transparent),
            ),
          ),
          // Search loading positioned below the search field using CompositedTransformFollower
          CompositedTransformFollower(
            link: _searchLayerLink,
            showWhenUnlinked: false,
            offset: const Offset(0, 8), // 8px below the search field
            targetAnchor: Alignment.bottomRight,
            followerAnchor: Alignment.topRight,
            child: Material(
              color: Colors.transparent,
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: AppDimensions.spaceXl(context) * 12,
                ),
              child: const AgencySearchResults(
                agencies: [],
                isLoading: true,
                ),
              ),
            ),
          ),
        ],
      ),
    );

    Overlay.of(context).insert(_overlayEntry!);
  }

  /// Handle agent tap from search results - navigate to summary screen
  Future<void> _handleAgentTap(BuildContext context, AgentSearchItem agent) async {
    try {
      print('CustomHeader: Agent tapped from search: ${agent.name} (${agent.code})');
      
      // Hide search results
      _hideSearchResults();
      
      // Extract agent number (code field contains the agent number)
      String agentNumber = agent.code.trim();
      
      if (agentNumber.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Error: Agent number is missing'),
            duration: Duration(seconds: 2),
          ),
        );
        return;
      }
      
      // Update lastPlaceViewedID with agent number
      // Format: agentNumber:XXXXXX (maintaining the colon format)
      final lastPlaceViewedID = '$agentNumber:XXXXXX';
      await _storageService.saveString(_lastPlaceViewedIDKey, lastPlaceViewedID);
      print('CustomHeader: Updated lastPlaceViewedID to: $lastPlaceViewedID');
      
      // Switch to Summary tab within current layout (do not push a new MainLayout)
      widget.onTabSelected(3);
    } catch (e) {
      print('CustomHeader: Error handling agent tap: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.error,
          content: Text('Error: Failed to load agent details: $e'),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  Future<void> _handleSearch(BuildContext context, String query) async {
    final value = query.trim();
    if (value.isEmpty) {
      _hideSearchResults();
      return;
    }
    _lastSearchQuery = value;
    _showSearchLoading(context);

    final numericValue = int.tryParse(value);
    final isNumberSearch = numericValue != null && numericValue > 99999;

    if (isNumberSearch) {
      final results = await widget.searchViewModel.searchByNumber(value);
      if (!mounted) return;
      if (_lastSearchQuery != value) return;
      if (results.isEmpty) {
        _hideSearchResults();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Producer Not Found!')),
        );
        return;
      }
      _showSearchResults(context, results);
      return;
    }

    final results = await widget.searchViewModel.searchByName(value);
    if (!mounted) return;
    if (_lastSearchQuery != value) return;
    if (results.isEmpty) {
      _hideSearchResults();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: AppColors.error,
          content: Text('Producer Not Found!')),
      );
      return;
    }
    _showSearchResults(context, results);
  }

  // String _getPageTitle() {
  //   // Map selected tab index to page title
  //   switch (widget.selectedTabIndex) {
  //     case 0:
  //       return 'Home';
  //     case 1:
  //       return 'Summary';
  //     case 2:
  //       return 'Call Plan';
  //     default:
  //       return 'Home';
  //   }
  // }

  int _getSelectedNavIndex() {
    // Find which nav item corresponds to the current selected tab
    for (int i = 0; i < navItems.length; i++) {
      if (navItems[i].tabIndex == widget.selectedTabIndex) {
        return i; // Return the index of the matching nav item
      }
    }
    // Default to Home (index 0) if no match found
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final selectedNavIndex = _getSelectedNavIndex();
    // final pageTitle = _getPageTitle();
    // Increased height significantly to accommodate icon + spacing + text without overflow
    final navbarHeight = AppDimensions.inputHeight(context) + AppDimensions.spaceMd(context) + AppDimensions.spaceMd(context);

    return Container(
      height: navbarHeight,
      constraints: BoxConstraints(
        minHeight: 70, // Increased minimum height to prevent overflow
      ),
      decoration: BoxDecoration(
        color: AppColors.white,
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.08),
            offset: const Offset(0, 2),
            blurRadius: AppDimensions.spaceSm(context),
          ),
        ],
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceSm(context)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Left Section: Logo + Title
            SizedBox(
              width: 220, // Fixed width for logo + title section
              child: Row(
                children: [
                  // DASH Logo
                  Padding(
                    padding: EdgeInsets.only(
                      left: AppDimensions.spaceLg(context),
                      right: AppDimensions.spaceMd(context),
                    ),
                    child: Image.asset(
                      AppAssets.appIcon,
                      height: AppDimensions.inputHeight(context),
                      fit: BoxFit.contain,
                      errorBuilder: (context, error, stackTrace) {
                        return SizedBox(
                          height: AppDimensions.inputHeight(context),
                          width: AppDimensions.inputHeight(context),
                          child: Icon(Icons.dashboard, size: AppDimensions.inputHeight(context)),
                        );
                      },
                    ),
                  ),

                  // Dynamic Page Title (Bold)
                  // Expanded(
                  //   child: CustomText(
                  //     text: pageTitle.toUpperCase(),
                  //     fontSize: AppTextStyles.h3(context).fontSize,
                  //     fontWeight: AppTextStyles.h3(context).fontWeight,
                  //     textColor: AppTextStyles.h3(context).color,
                  //     maxLines: 1,
                  //     overflow: TextOverflow.ellipsis,
                  //   ),
                  // ),
                ],
              ),
            ),

            // Center Section: Navigation Items (centered, takes remaining space)
            Expanded(
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceSm(context)),
                child: Center(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(navItems.length, (index) {
                      final item = navItems[index];
                      final isSelected = selectedNavIndex == index;

                      return _NavItemWidget(
                        item: item,
                        isSelected: isSelected,
                        onTap: () {
                          // Always use the callback - let the parent layout handle content switching
                          widget.onTabSelected(item.tabIndex);
                        },
                      );
                    }),
                  ),
                ),
              ),
            ),

            // Right Section: Search + Avatar (Fixed width, no empty space)
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Search Field
                _buildSearch(context),

                SizedBox(width: AppDimensions.spaceSm(context)),

                // Profile Avatar
                _buildProfile(context),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // SEARCH
  // --------------------------------------------------------------------------

  Widget _buildSearch(BuildContext context) {
    final inputHeight = AppDimensions.inputHeight(context);
    
    return CompositedTransformTarget(
      link: _searchLayerLink,
      child: Container(
      width: 280, // Fixed width to prevent empty space
      height: inputHeight,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(inputHeight / 2),
        border: Border.all(
          color: AppColors.borderLight, // Light grey border
          width: 1.0, // Thin border
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Search icon on the far left
          Padding(
            padding: EdgeInsets.only(
              left: AppDimensions.spaceMd(context),
              right: AppDimensions.spaceSm(context),
            ),
            child: Icon(
              Icons.search,
              size: AppDimensions.iconSize18(context),
              color: AppColors.textSecondary, // Grey icon
            ),
          ),
          // Text field in the middle
          Expanded(
            child: TextField(
              controller: _searchController,
              onChanged: (value) {
                final trimmedValue = value.trim();
                if (trimmedValue.length < 3) {
                  _hideSearchResults();
                  return;
                }
                _handleSearch(context, trimmedValue);
              },
              style: AppTextStyles.bodyMedium(context).copyWith(
                color: AppColors.textPrimary,
              ),
              decoration: InputDecoration(
                hintText: 'Producer # or Name',
                hintStyle: AppTextStyles.bodyMedium(context).copyWith(
                  color: AppColors.textSecondary, // Light grey placeholder
                ),
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                hoverColor: AppColors.white, // Keep white on hover
                fillColor: AppColors.white, // White background
                filled: true, // Enable fill color
                isDense: true,
                contentPadding: EdgeInsets.zero, // Remove extra padding
              ),
            ),
          ),
          // Clear icon on the far right (always visible)
          ValueListenableBuilder<bool>(
            valueListenable: _hasSearchText,
            builder: (context, hasTextValue, child) {
              return Padding(
                padding: EdgeInsets.only(
                  right: AppDimensions.spaceMd(context),
                  left: AppDimensions.spaceSm(context),
                ),
                child: GestureDetector(
                  onTap: hasTextValue
                      ? () {
                          _searchController.clear();
                          _hasSearchText.value = false;
                          _hideSearchResults();
                        }
                      : null,
                  child: Icon(
                    Icons.close,
                    size: AppDimensions.iconSize16(context),
                    color: AppColors.textSecondary, // Grey icon
                  ),
                ),
              );
            },
          ),
        ],
      ),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // PROFILE
  // --------------------------------------------------------------------------

  Widget _buildProfile(BuildContext context) {
    return CompositedTransformTarget(
      link: _profileLayerLink,
      child: GestureDetector(
        onTap: () => _showProfileModal(context),
        child: Container(
          width: AppDimensions.inputHeight(context),
          height: AppDimensions.inputHeight(context),
          margin: EdgeInsets.only(right: AppDimensions.spaceLg(context)),
          decoration: BoxDecoration(
            color: AppColors.primaryBlue,
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Text(
              _profileViewModel.userInitials,
              style: AppTextStyles.bodyMedium(context).copyWith(
                color: AppColors.white,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Individual navigation item widget
class _NavItemWidget extends StatelessWidget {
  final NavItem item;
  final bool isSelected;
  final VoidCallback onTap;

  const _NavItemWidget({
    required this.item,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radiusSm(context)),
      child: Container(
        constraints: BoxConstraints(
          minWidth: 60, // Ensure minimum width for text
        ),
        padding: EdgeInsets.symmetric(
          horizontal: AppDimensions.spaceSm(context),
          vertical: AppDimensions.spaceXs(context),
        ),
        margin: EdgeInsets.symmetric(
          horizontal: AppDimensions.spaceXs(context),
        ),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primaryBlue : AppColors.transparent,
          borderRadius: BorderRadius.circular(AppDimensions.radiusSm(context)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Icon or Image
            if (item.iconPath != null)
              // Use PNG image for Agents and Prospects with error handling
              Image.asset(
                isSelected && item.iconPathActive != null
                    ? item.iconPathActive!
                    : item.iconPath!,
                width: 20.0,
                height: 20.0,
                color: isSelected ? AppColors.white : AppColors.textSecondary,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) {
                  // Fallback to icon if image fails to load
                  return FaIcon(
                    FontAwesomeIcons.userGroup,
                    size: 20.0,
                    color: isSelected ? AppColors.white : AppColors.textSecondary,
                  );
                },
              )
            else if (item.icon != null)
              // Use Font Awesome icon for other items
              FaIcon(
                item.icon!,
                size: 20.0,
                color: isSelected ? AppColors.white : AppColors.textSecondary,
              ),
            SizedBox(height: 4),
            // Text below icon - Ensure full text is visible
            CustomText(
              text: item.label,
              fontSize: AppTextStyles.bodySmall(context).fontSize ?? 12,
              fontWeight: isSelected
                  ? FontWeight.w600
                  : FontWeight.normal,
              textColor: isSelected
                  ? AppColors.white
                  : AppColors.textSecondary,
              maxLines: 1,
              overflow: TextOverflow.clip, // Use clip to show full text without ellipsis
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
