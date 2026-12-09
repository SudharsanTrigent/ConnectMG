import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/services/server_state_service.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/widgets/common/custom_segment.dart';
import 'package:flutter/material.dart';

class OSISServerCard extends StatefulWidget {
  final bool Function(int index)? onSegmentChange;
  final VoidCallback? onServerSwitched;

  const OSISServerCard({
    super.key,
    this.onSegmentChange,
    this.onServerSwitched,
  });

  @override
  State<OSISServerCard> createState() => _OSISServerCardState();
}

class _OSISServerCardState extends State<OSISServerCard> {
  late final ServerStateService _serverStateService;
  late final StorageService _storageService;
  int selectedIndex = 0;

  @override
  void initState() {
    super.initState();
    _serverStateService = getIt<ServerStateService>();
    _storageService = getIt<StorageService>();
    // Initialize selectedIndex based on current server state
    final currentState = _serverStateService.getCurrentState();
    selectedIndex = currentState == 'FL' ? 1 : 0;
  }

  Future<void> _onSegmentChange(int index) async {
    if (index == selectedIndex) {
      return;
    }
    
    // Check if callback prevents the change
    final shouldChange = widget.onSegmentChange?.call(index) ?? true;
    if (!shouldChange) {
      return;
    }

    // Determine new state
    final newState = index == 1 ? 'FL' : 'TX';
    final currentState = _serverStateService.getCurrentState();
    
    // Only proceed if state is actually changing
    if (newState == currentState) {
      return;
    }

    try {
      // Clear all agent-related cached data when switching servers
      await _storageService.clearLastClosestAgent();
      await _storageService.clearLastCheckoutAgent();
      await _storageService.clearAgentAccessData();
      await _storageService.clearLastPlaceViewedID();

      // Update server state
      await _serverStateService.setServerState(newState);

      // Small delay to ensure state is persisted before API calls
      await Future.delayed(const Duration(milliseconds: 100));

      // Update UI
      setState(() => selectedIndex = index);

      // Notify parent to refresh data
      if (widget.onServerSwitched != null) {
        widget.onServerSwitched!();
      }
    } catch (e) {
      print('OSISServerCard: Error switching server state: $e');
      // Revert UI on error
      setState(() => selectedIndex = currentState == 'FL' ? 1 : 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppDimensions.padding10(context),
      width: double.infinity,
      height: AppDimensions.height94(context),
      decoration: BoxDecoration(
        color: AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // TITLE
          Text(
            'OSIS Server',
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              fontWeight: FontWeight.w400,
              color: AppColors.textBlack87,
            ),
          ),
          SizedBox(
            width: AppDimensions.width260(context),
            child: CustomSegment(
              backgroundColor: AppColors.surface,
              values: ['TX', 'FL'],
              initialIndex: selectedIndex,
              isSwitchEnabled: false,
              onChange: _onSegmentChange,
            ),
          ),
        ],
      ),
    );
  }
}
