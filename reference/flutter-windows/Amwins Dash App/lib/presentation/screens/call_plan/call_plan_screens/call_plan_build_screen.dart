import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/core/themes/text_styles.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/call_plan_build_view_model.dart';
import 'package:dash/presentation/widgets/common/custom_button.dart';
import 'package:dash/presentation/widgets/common/custom_header.dart';
import 'package:dash/presentation/widgets/common/main_layout_tab_switcher.dart';
import 'package:dash/presentation/widgets/map_widget.dart';
import 'package:flutter/material.dart';

import '../../../routes/route_names.dart';

class CallPlanBuildScreen extends StatefulWidget {
  final bool showHeader;

  const CallPlanBuildScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<CallPlanBuildScreen> createState() => _CallPlanBuildScreenState();
}

class _CallPlanBuildScreenState extends State<CallPlanBuildScreen> {
  static const String _googleMapsApiKey = 'AIzaSyC717sEF6Y0HEUo7Rnp7nB-8RGQ5_6eR_8';

  late final CallPlanBuildViewModel _viewModel;
  late final AgentSearchViewModel _searchViewModel;
  final TextEditingController _searchController = TextEditingController();
  final TextEditingController _agentsCountController = TextEditingController();
  final ValueNotifier<bool> _hasSearchText = ValueNotifier<bool>(false);
  final GlobalKey _mapKey = GlobalKey();

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<CallPlanBuildViewModel>();
    _searchViewModel = getIt<AgentSearchViewModel>();
    _viewModel.initializeLocation();
    _agentsCountController.text = '${_viewModel.agentsCount}';
    _searchController.addListener(() {
      _hasSearchText.value = _searchController.text.isNotEmpty;
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _agentsCountController.dispose();
    _hasSearchText.dispose();
    _viewModel.dispose();
    super.dispose();
  }

  Future<void> _handleSearch() async {
    final result = await _viewModel.searchLocation(
      query: _searchController.text,
      apiKey: _googleMapsApiKey,
    );
    if (result == null) {
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context);
      messenger.hideCurrentSnackBar();
      messenger.showSnackBar(
        const SnackBar(
          backgroundColor: Colors.red,
          content: Text('Place not found. Try again.'),
          duration: Duration(seconds: 2),
          behavior: SnackBarBehavior.fixed,
        ),
      );
      return;
    }
    await _navigateMapTo(
      result.latitude,
      result.longitude,
      result.name,
      zoomLevel: 12,
    );
  }

  Future<void> _handleResetLocation() async {
    _searchController.clear();
    _hasSearchText.value = false;
    final location = await _viewModel.resetToCurrentLocation();
    if (location == null) return;
    await _navigateMapTo(location.latitude, location.longitude, null);
  }

  Future<void> _handleResetAll() async {
    _searchController.clear();
    _hasSearchText.value = false;
    _agentsCountController.text = '${CallPlanBuildViewModel.agentsCountMax}';
    await _viewModel.resetAll();
    if (_viewModel.latitude != null && _viewModel.longitude != null) {
      await _navigateMapTo(
        _viewModel.latitude!,
        _viewModel.longitude!,
        _viewModel.locationName,
      );
    }
  }

  Future<void> _navigateMapTo(
    double latitude,
    double longitude,
    String? name,
    {int? zoomLevel}
  ) async {
    final currentState = _mapKey.currentState;
    if (currentState == null) return;
    await (currentState as dynamic).navigateToLocation(
      latitude: latitude,
      longitude: longitude,
      locationName: name,
      zoomLevel: zoomLevel,
    );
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
          backgroundColor: AppColors.white,
          body: Column(
            children: [
              if (widget.showHeader)
                CustomHeader(
                  selectedTabIndex: 2, // Call Plan tab index
                  onTabSelected: _handleTabSelected,
                  searchViewModel: _searchViewModel,
                  titleOverride: 'CP: Build',
                ),
              Expanded(
                child: Row(
                  children: [
                    Expanded(
                      flex: 11,
                      child: Padding(
                        padding: EdgeInsets.zero,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SizedBox(height: AppDimensions.spaceMd(context)),
                            Padding(
                              padding: EdgeInsets.only(left: AppDimensions.spaceSm(context)),
                              child: Text(
                                'Set Region',
                                style: AppTextStyles.bodyMedium(context).copyWith(
                                  fontWeight: FontWeight.w500,
                                  color: AppColors.textPrimaryDark,
                                ),
                              ),
                            ),
                            SizedBox(height: AppDimensions.spaceSm(context)),
                            _buildSearchRow(context),
                            SizedBox(height: AppDimensions.spaceSm(context)),
                            Expanded(child: _buildMap(context)),
                          ],
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 9,
                      child: _buildFiltersPanel(context),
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

  Widget _buildSearchRow(BuildContext context) {
    final inputHeight = AppDimensions.inputHeight(context);

    return Padding(
      padding: EdgeInsets.only(
        left: AppDimensions.spaceSm(context),
        right: AppDimensions.spaceSm(context),
      ),
      child: Row(
        children: [
          Expanded(
            child: Container(
              height: inputHeight,
              decoration: BoxDecoration(
                color: AppColors.backgroundLight,
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(AppDimensions.radius20(context)),
                  bottomLeft: Radius.circular(AppDimensions.radius20(context)),
                ),
              ),
            child: TextField(
              controller: _searchController,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => _handleSearch(),
              decoration: InputDecoration(
                hintText: 'Place, City or Zip to Search',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.only(
                      topLeft: Radius.circular(AppDimensions.radius8(context)),
                      bottomLeft: Radius.circular(AppDimensions.radius8(context)),
                      topRight: Radius.circular(0),
                      bottomRight: Radius.circular(0),
                    ),
                    borderSide: BorderSide.none,
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.only(
                      topLeft: Radius.circular(AppDimensions.radius8(context)),
                      bottomLeft: Radius.circular(AppDimensions.radius8(context)),
                    ),
                    borderSide: BorderSide.none,
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.only(
                      topLeft: Radius.circular(AppDimensions.radius8(context)),
                      bottomLeft: Radius.circular(AppDimensions.radius8(context)),
                    ),
                    borderSide: const BorderSide(color: Colors.blue),
                  ),
                  filled: true,
                  fillColor: AppColors.cpbuildTextfieldBackground,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16),
                suffixIcon: ValueListenableBuilder<bool>(
                  valueListenable: _hasSearchText,
                  builder: (context, hasText, child) {
                    if (!hasText) return const SizedBox.shrink();
                    return IconButton(
                      icon: Icon(
                        Icons.close,
                        size: AppDimensions.iconSize16(context),
                        color: AppColors.textSecondary,
                      ),
                      onPressed: () {
                        _searchController.clear();
                        _hasSearchText.value = false;
                      },
                    );
                  },
                ),
              ),
              ),
            ),
          ),
          SizedBox(
            height: inputHeight,
            width: inputHeight,
            child: FilledButton(
              onPressed: _handleSearch,
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.primaryBlueDark,
                padding: EdgeInsets.zero,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.only(
                    topRight: Radius.circular(AppDimensions.radius8(context)),
                    bottomRight: Radius.circular(AppDimensions.radius8(context)),
                  ),
                ),
              ),
              child: const Icon(Icons.search, color: AppColors.white),
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          SizedBox(
            height: inputHeight,
            child: CustomButton(
              text: 'Reset',
              onPressed: _handleResetLocation,
              backgroundColor: AppColors.backgroundLight,
              textColor: AppColors.textSecondary,
              borderRadius: AppDimensions.radius8(context),
              padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceLg(context)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMap(BuildContext context) {
    if (_viewModel.isLocationLoading || _viewModel.latitude == null || _viewModel.longitude == null) {
      return Container(
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
        ),
        child: const Center(child: CircularProgressIndicator()),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        return MapWidget(
          key: _mapKey,
          defaultLatitude: _viewModel.latitude!,
          defaultLongitude: _viewModel.longitude!,
          defaultZoom: 11,
          apiKey: _googleMapsApiKey,
          height: constraints.maxHeight,
          width: constraints.maxWidth,
          userLatitude: _viewModel.latitude,
          userLongitude: _viewModel.longitude,
          userName: _viewModel.userName ?? 'You',
        );
      },
    );
  }

  Widget _buildFiltersPanel(BuildContext context) {
    return SizedBox(
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.callPlanLegendsContainer,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: AppDimensions.spaceRg(context)),
            Padding(
              padding: EdgeInsets.only(
                left: AppDimensions.spaceMd(context),
                right: AppDimensions.spaceMd(context),
                bottom: AppDimensions.spaceMd(context),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.tune, color: AppColors.textPrimaryDark, size: 18),
                      SizedBox(width: AppDimensions.spaceSm(context)),
                      Text(
                        'Filters',
                        style: AppTextStyles.bodyMedium(context).copyWith(
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimaryDark,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  Text(
                    'AGENTS',
                    style: AppTextStyles.bodySmall(context).copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimaryDark,
                    ),
                  ),
                  _buildCheckbox(
                    context,
                    label: 'Active',
                    value: _viewModel.activeSelected,
                    onChanged: (value) => _viewModel.toggleActive(value ?? false),
                  ),
                  _buildCheckbox(
                    context,
                    label: 'Suspended',
                    value: _viewModel.suspendedSelected,
                    onChanged: (value) => _viewModel.toggleSuspended(value ?? false),
                  ),
                  _buildCheckbox(
                    context,
                    label: 'Canceled',
                    value: _viewModel.cancelledSelected,
                    onChanged: (value) => _viewModel.toggleCancelled(value ?? false),
                  ),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  Center(
                    child: Container(
                      width: double.infinity,
                      margin: EdgeInsets.only(right: AppDimensions.spaceLg(context)),
                      height: 2,
                      color: AppColors.divider,
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  // PROSPECTS (not enabled yet)
                  // Text(
                  //   'PROSPECTS',
                  //   style: AppTextStyles.bodySmall(context).copyWith(
                  //     fontWeight: FontWeight.w700,
                  //     color: AppColors.textSecondary,
                  //   ),
                  // ),
                  // _buildCheckbox(
                  //   context,
                  //   label: 'Active',
                  //   value: false,
                  //   onChanged: (_) {},
                  // ),
                  Text(
                    'ASSIGNED TO',
                    style: AppTextStyles.bodySmall(context).copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimaryDark,
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceSm(context)),
                  Padding(
                    padding: EdgeInsets.only(left: AppDimensions.spaceSm(context)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _buildRadio(
                          context,
                          label: 'Me',
                          value: true,
                          groupValue: _viewModel.assignedToMe,
                          onChanged: (_) => _viewModel.setAssignedToMe(true),
                        ),
                        SizedBox(width: AppDimensions.spaceMd(context)),
                        _buildRadio(
                          context,
                          label: 'Any Rep',
                          value: false,
                          groupValue: _viewModel.assignedToMe,
                          onChanged: (_) => _viewModel.setAssignedToMe(false),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  Center(
                    child: Container(
                      width: double.infinity,
                      margin: EdgeInsets.only(right: AppDimensions.spaceLg(context)),
                      height: 2,
                      color: AppColors.divider,
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  Text(
                    'RADIUS',
                    style: AppTextStyles.bodySmall(context).copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimaryDark,
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceSm(context)),
                  _buildRadiusSlider(context),
                  SizedBox(height: AppDimensions.spaceMd(context)),
                  Text(
                    'AGENTS COUNT',
                    style: AppTextStyles.bodySmall(context).copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimaryDark,
                    ),
                  ),
                  SizedBox(height: AppDimensions.spaceSm(context)),
                  _buildAgentsCountRow(context),
                ],
              ),
            ),
            const Spacer(),
            Container(
              padding: AppDimensions.padding12(context),
              decoration: const BoxDecoration(
                color: AppColors.white,
              ),
              child: Row(
                children: [
                Expanded(
                  child: CustomButton(
                    text: 'Reset',
                    onPressed: _handleResetAll,
                    backgroundColor: AppColors.backgroundLight,
                    textColor: AppColors.textSecondary,
                    borderRadius: AppDimensions.radius12(context),
                    isLoading: _viewModel.isLocationLoading,
                  ),
                ),
                  SizedBox(width: AppDimensions.spaceSm(context)),
                Expanded(
                  child: CustomButton(
                    text: 'Show Results',
                    onPressed: () async {
                      final success = await _viewModel.showResults();
                      if (!mounted) return;
                      if (success) {
                        await _viewModel.setTableViewOrigin('build');
                        if (!mounted) return;
                        Navigator.of(context).pushNamed(RouteNames.callPlanTableView);
                      }
                    },
                    backgroundColor: AppColors.primaryBlueDark,
                    textColor: AppColors.white,
                    isLoading: _viewModel.isLoading,
                    borderRadius: AppDimensions.radius12(context),
                  ),
                ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCheckbox(
    BuildContext context, {
    required String label,
    required bool value,
    required ValueChanged<bool?> onChanged,
  }) {
    return CheckboxListTile(
      contentPadding: EdgeInsets.zero,
      dense: true,
      visualDensity: const VisualDensity(horizontal: -4, vertical: -3),
      activeColor: AppColors.primaryBlueDark,
      checkColor: AppColors.white,
      side: const BorderSide(color: AppColors.textPrimaryDark),
      controlAffinity: ListTileControlAffinity.leading,
      title: Text(
        label,
        style: AppTextStyles.bodySmall(context).copyWith(
          color: AppColors.textPrimaryDark,
        ),
      ),
      value: value,
      onChanged: onChanged,
    );
  }

  Widget _buildRadio(
    BuildContext context, {
    required String label,
    required bool value,
    required bool groupValue,
    required ValueChanged<bool?> onChanged,
  }) {
    return InkWell(
      onTap: () => onChanged(value),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Radio<bool>(
            value: value,
            groupValue: groupValue,
            onChanged: onChanged,
            visualDensity: const VisualDensity(horizontal: -4, vertical: -4),
            fillColor: MaterialStateProperty.resolveWith(
              (states) => states.contains(MaterialState.selected)
                  ? AppColors.primaryBlueDark
                  : AppColors.textPrimaryDark,
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          Text(
            label,
            style: AppTextStyles.bodySmall(context).copyWith(
              color: AppColors.textPrimaryDark,
            ),
          ),
        ],
      ),
    );
  }

  static const List<int> _agentsCountOptions = [10, 20, 50, 100, 200];

  Widget _buildRadiusSlider(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(right: AppDimensions.spaceLg(context)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '${CallPlanBuildViewModel.radiusMin}',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.backgroundLight,
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  '${_viewModel.radius}',
                  style: AppTextStyles.bodySmall(context).copyWith(
                    fontWeight: FontWeight.w500,
                    color: AppColors.textPrimaryDark,
                  ),
                ),
              ),
              Text(
                '${CallPlanBuildViewModel.radiusMax}',
                style: AppTextStyles.bodySmall(context).copyWith(
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              activeTrackColor: AppColors.primaryBlueDark,
              inactiveTrackColor: AppColors.divider,
              thumbColor: AppColors.primaryBlueDark,
              overlayColor: AppColors.primaryBlueDark.withValues(alpha: 0.2),
              trackHeight: 6,
            ),
            child: Slider(
              value: _viewModel.radius.toDouble(),
              min: CallPlanBuildViewModel.radiusMin.toDouble(),
              max: CallPlanBuildViewModel.radiusMax.toDouble(),
              divisions: 99,
              onChanged: (v) => _viewModel.setRadius(v.round()),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAgentsCountRow(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(right: AppDimensions.spaceLg(context)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SizedBox(
            width: 56,
            height: 36,
            child: TextField(
              controller: _agentsCountController,
              keyboardType: TextInputType.number,
              textAlign: TextAlign.center,
              style: AppTextStyles.bodySmall(context).copyWith(
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimaryDark,
              ),
              decoration: InputDecoration(
                contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                filled: true,
                fillColor: AppColors.backgroundLight,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                  borderSide: const BorderSide(color: AppColors.divider),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                  borderSide: const BorderSide(color: AppColors.divider),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                  borderSide: const BorderSide(color: AppColors.primaryBlueDark),
                ),
              ),
              onChanged: (text) {
                final v = int.tryParse(text);
                if (v != null) {
                  if (v >= 1 && v <= CallPlanBuildViewModel.agentsCountMax) {
                    _viewModel.setAgentsCount(v);
                  } else if (v > CallPlanBuildViewModel.agentsCountMax) {
                    _viewModel.setAgentsCount(CallPlanBuildViewModel.agentsCountMax);
                    _agentsCountController.text = '${CallPlanBuildViewModel.agentsCountMax}';
                  }
                }
              },
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          Expanded(
            child: Wrap(
              spacing: AppDimensions.spaceSm(context),
              runSpacing: AppDimensions.spaceSm(context),
              children: _agentsCountOptions
                  .map((n) => _agentsCountChip(
                        context,
                        n,
                        '${n}',
                        onSelected: () => _agentsCountController.text = '$n',
                      ))
                  .toList(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _agentsCountChip(
    BuildContext context,
    int value,
    String label, {
    VoidCallback? onSelected,
  }) {
    final isSelected = _viewModel.agentsCount == value;
    return Material(
      color: isSelected ? AppColors.primaryBlueDark : AppColors.backgroundLight,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: () {
          _viewModel.setAgentsCount(value);
          onSelected?.call();
        },
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: AppDimensions.spaceMd(context),
            vertical: AppDimensions.spaceXs(context),
          ),
          child: Text(
            label,
            style: AppTextStyles.bodySmall(context).copyWith(
              fontWeight: FontWeight.w500,
              color: isSelected ? AppColors.white : AppColors.textPrimaryDark,
            ),
          ),
        ),
      ),
    );
  }
}
