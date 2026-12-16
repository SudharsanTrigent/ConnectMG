import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

class GoalMiniCard extends StatelessWidget {
  final String description;
  final String badgeText;
  final String value;
  final int current;
  final int total;
  final Color color;
  final IconData? icon;
  final String? iconAsset;
  final VoidCallback? onTap;

  const GoalMiniCard({
    super.key,
    required this.description,
    required this.badgeText,
    required this.value,
    required this.current,
    required this.total,
    required this.color,
    this.icon,
    this.iconAsset,
    this.onTap,
  }) : assert(icon != null || iconAsset != null,
            'Either icon or iconAsset must be provided');

  static const double _goalIconOpacity = 0.65;
  static const double _goalAssetIconScaleY = 1.25;

  Widget _buildLargeIcon(BuildContext context) {
    final size = AppDimensions.iconSize60(context) * 1.5;
    final iconWidth = size * 0.7;
    final iconColor = color.withValues(alpha: _goalIconOpacity);
    if (iconAsset != null) {
      return Transform.scale(
        scaleY: _goalAssetIconScaleY,
        alignment: Alignment.topLeft,
        child: SizedBox(
          width: iconWidth,
          height: size,
          child: ColorFiltered(
            colorFilter: ColorFilter.mode(iconColor, BlendMode.srcIn),
            child: Image.asset(
              iconAsset!,
              width: iconWidth,
              height: size,
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => Icon(
                Icons.image_not_supported,
                size: size,
                color: iconColor,
              ),
            ),
          ),
        ),
      );
    }
    return Icon(icon!, size: size, color: iconColor);
  }

  @override
  Widget build(BuildContext context) {
    final progress = total == 0 ? 0.0 : current / total;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
      child: Container(
        padding: AppDimensions.padding10(context),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          border: Border.all(color: color.withValues(alpha: 0.2)),
        ),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            // Large background icon – minimal padding, adapts to tile edge
            Positioned(
              left: -10,
              top: -10,
              child: _buildLargeIcon(context),
            ),
            // Content unchanged
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // HEADER (badge only; icon is in Stack)
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const SizedBox.shrink(),
                    Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius:
                      BorderRadius.circular(AppDimensions.radius20(context)),
                ),
                child: Text(
                  badgeText,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize11(context),
                    fontWeight: FontWeight.w600,
                    color: color,
                  ),
                ),
              ),
            ],
          ),

                // VALUE - Centered and resized within blank space
                SizedBox(
                  height: 60,
                  child: Center(
                    child: Text(
                      value,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize36(context),
                        fontWeight: FontWeight.bold,
                        color: color,
                        height: 1.0,
                      ),
                    ),
                  ),
                ),

                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      description,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w400,
                        color: AppColors.grey600,
                        height: 1.0,
                      ),
                    ),
                    Text(
                      '$current/$total',
                      style: TextStyle(fontSize: 11, color: AppColors.grey600),
                    ),
                  ],
                ),

                const SizedBox(height: 5),

                // PROGRESS
                ClipRRect(
                  borderRadius: BorderRadius.circular(AppDimensions.radius6(context)),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 8,
                    backgroundColor: color.withValues(alpha: 0.15),
                    valueColor: AlwaysStoppedAnimation<Color>(color),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
