import 'package:flutter/material.dart';

import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/models/call_plan_item.dart';

class CallPlanOverlay extends StatefulWidget {
  static const double popoverWidth = 320;
  static const double popoverHeight = 280;

  final Widget child;
  final List<CallPlanItem> visits;
  final bool isVisible;
  final VoidCallback onDismiss;

  const CallPlanOverlay({
    super.key,
    required this.child,
    required this.visits,
    required this.isVisible,
    required this.onDismiss,
  });

  @override
  State<CallPlanOverlay> createState() => _CallPlanOverlayState();
}

class _CallPlanOverlayState extends State<CallPlanOverlay> {
  final LayerLink _layerLink = LayerLink();
  OverlayEntry? _entry;

  bool get _isShown => _entry != null;

  @override
  void didUpdateWidget(covariant CallPlanOverlay oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isVisible && !_isShown) {
      _scheduleShow();
    } else if (!widget.isVisible && _isShown) {
      _scheduleHide();
    } else if (widget.isVisible && _isShown) {
      _scheduleHide();
      _scheduleShow();
    }
  }

  void _scheduleShow() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _isShown || !widget.isVisible) return;
      _show();
    });
  }

  void _scheduleHide() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_isShown || widget.isVisible) return;
      _hide();
    });
  }

  void _show() {
    final popoverWidth = CallPlanOverlay.popoverWidth;
    final popoverHeight = CallPlanOverlay.popoverHeight;

    _entry = OverlayEntry(
      builder: (context) => Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              onTap: widget.onDismiss,
              child: Container(color: Colors.transparent),
            ),
          ),
          CompositedTransformFollower(
            link: _layerLink,
            showWhenUnlinked: false,
            targetAnchor: Alignment.centerLeft,
            followerAnchor: Alignment.centerRight,
            offset: const Offset(-10, 60),
            child: Material(
              color: Colors.transparent,
              child: SizedBox(
                width: popoverWidth,
                height: popoverHeight,
                child: _CallPlanPopover(
                  visits: widget.visits,
                ),
              ),
            ),
          ),
        ],
      ),
    );

    Overlay.of(context).insert(_entry!);
  }

  void _hide() {
    _entry?.remove();
    _entry = null;
  }

  @override
  void dispose() {
    _hide();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return CompositedTransformTarget(
      link: _layerLink,
      child: widget.child,
    );
  }
}

class _CallPlanPopover extends StatelessWidget {
  final List<CallPlanItem> visits;

  const _CallPlanPopover({
    required this.visits,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned(
          right: -8,
          top: (CallPlanOverlay.popoverHeight / 2) - 65,
          child: CustomPaint(
            size: const Size(16, 16),
            painter: _RightArrowPainter(),
          ),
        ),
        SizedBox(
          width: CallPlanOverlay.popoverWidth,
          height: CallPlanOverlay.popoverHeight,
          child: Container(
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(
                AppDimensions.radius4(context),
              ),
              boxShadow: [
                BoxShadow(
                  color: AppColors.black.withValues(alpha: 0.15),
                  blurRadius: 12,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: visits.isEmpty
                ? Center(
                    child: Text(
                      'No visits.',
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize14(context),
                        color: AppColors.grey600,
                      ),
                    ),
                  )
                : ListView.separated(
                    padding: EdgeInsets.zero,
                    itemCount: visits.length,
                    separatorBuilder: (_, _) => Divider(
                      height: 1,
                      color: AppColors.grey200,
                    ),
                    itemBuilder: (context, index) {
                      final visit = visits[index];
                      return Padding(
                        padding: AppDimensions.paddingH16V12(context),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              visit.agentName,
                              style: TextStyle(
                                fontSize: AppDimensions.fontSize14(context),
                                fontWeight: FontWeight.w600,
                                color: AppColors.textBlack87,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '#${visit.agentNumber}',
                              style: TextStyle(
                                fontSize: AppDimensions.fontSize12(context),
                                color: AppColors.grey600,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }
}

class _RightArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;

    final path = Path();
    // Draw a right-pointing triangle
    path.moveTo(size.width, size.height / 2); // Right point
    path.lineTo(0, 0); // Top left
    path.lineTo(0, size.height); // Bottom left
    path.close();

    canvas.drawPath(path, paint);

    final borderPaint = Paint()
      ..color = AppColors.grey200
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    canvas.drawPath(path, borderPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
