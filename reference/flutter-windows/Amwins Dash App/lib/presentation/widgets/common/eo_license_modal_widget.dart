import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// E&O License Modal Widget
/// Displays E&O License information in a tooltip/modal format
class EOLicenseModalWidget {
  /// Show the E&O License modal as a tooltip/popover
  static void show({
    required BuildContext context,
    required String licenseName,
    required String expDate,
    required String limit,
    required GlobalKey anchorKey,
    GlobalKey? chevronKey,
  }) {
    // Get the render box of the anchor widget
    final RenderBox? renderBox = anchorKey.currentContext?.findRenderObject() as RenderBox?;
    if (renderBox == null) return;

    // Get the position of the anchor widget
    final Offset position = renderBox.localToGlobal(Offset.zero);
    final Size size = renderBox.size;

    // Calculate the position for the modal (to the right of the anchor)
    // const double modalWidth = 200.0;
    const double gap = 8.0; // Gap between card and modal
    final double modalX = position.dx + size.width + gap;
    final double modalY = position.dy; // Align top with card

    // Calculate arrow position to point at chevron icon
    double arrowTop = 24.0; // Default position
    if (chevronKey != null) {
      final RenderBox? chevronRenderBox = chevronKey.currentContext?.findRenderObject() as RenderBox?;
      if (chevronRenderBox != null) {
        final Offset chevronPosition = chevronRenderBox.localToGlobal(Offset.zero);
        final Offset anchorPosition = renderBox.localToGlobal(Offset.zero);
        // Calculate relative position of chevron within the card
        final double chevronRelativeY = chevronPosition.dy - anchorPosition.dy;
        final double chevronCenterY = chevronRelativeY + (chevronRenderBox.size.height / 2);
        // Arrow should point to the center of the chevron icon
        arrowTop = chevronCenterY - 10; // Subtract half arrow height (10) to center it
      }
    }

    showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'E&O License',
      barrierColor: Colors.transparent,
      transitionDuration: const Duration(milliseconds: 200),
      pageBuilder: (context, animation, secondaryAnimation) {
        return Stack(
          children: [
            // Transparent overlay to close on tap
            Positioned.fill(
              child: GestureDetector(
                onTap: () => Navigator.of(context).pop(),
                child: Container(color: Colors.transparent),
              ),
            ),
            // Modal positioned relative to anchor
            Positioned(
              left: modalX,
              top: modalY,
              child: Material(
                color: Colors.transparent,
                elevation: 8,
                child: ClipRect(
                  clipBehavior: Clip.none,
                  child: _EOLicenseModalContent(
                    licenseName: licenseName,
                    expDate: expDate,
                    limit: limit,
                    arrowTop: arrowTop,
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// Content widget for the E&O License modal
class _EOLicenseModalContent extends StatelessWidget {
  final String licenseName;
  final String expDate;
  final String limit;
  final double arrowTop;

  const _EOLicenseModalContent({
    required this.licenseName,
    required this.expDate,
    required this.limit,
    this.arrowTop = 24.0,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        // Modal content
        Container(
          width: 200,
          padding: AppDimensions.padding16(context),
          decoration: BoxDecoration(
            color: AppColors.white,
            borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
            boxShadow: [
              BoxShadow(
                color: AppColors.black.withValues(alpha: 0.15),
                blurRadius: 8,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // License Name
              Text(
                licenseName,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize16(context),
                  fontWeight: FontWeight.w600,
                  color: AppColors.textBlack87,
                ),
              ),
              const SizedBox(height: 12),
              // Exp Date
              Text(
                'Exp Date: $expDate',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.textBlack87,
                ),
              ),
              const SizedBox(height: 8),
              // Limit
              Text(
                limit,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.textBlack87,
                ),
              ),
            ],
          ),
        ),
        // Arrow pointing left - positioned outside the container to point at chevron
        Positioned(
          left: -10,
          top: arrowTop,
          child: CustomPaint(
            size: const Size(10, 20),
            painter: _ArrowPainter(),
          ),
        ),
      ],
    );
  }
}

/// Custom painter for drawing a left-pointing arrow
class _ArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    // Draw arrow pointing left (triangle pointing left)
    final paint = Paint()
      ..color = AppColors.white
      ..style = PaintingStyle.fill;

    // Create a left-pointing triangle
    final path = Path()
      ..moveTo(0, size.height / 2) // Left point (tip of arrow)
      ..lineTo(size.width, 0) // Top right
      ..lineTo(size.width, size.height) // Bottom right
      ..close();

    canvas.drawPath(path, paint);

    // Add shadow/border for depth
    final shadowPaint = Paint()
      ..color = AppColors.black.withValues(alpha: 0.1)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;

    canvas.drawPath(path, shadowPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
