import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

class PerformanceMetricsGridView extends StatelessWidget {
  final String newBusinessApp;
  final String requests;
  final String writtenPremium;
  final String inforcePolicy;
  final String lossRatio;
  final String penetration;
  final String newBusinessAppColor;
  final String requestsColor;
  final String writtenPremiumColor;
  final String inforcePolicyColor;
  final String lossRatioColor;
  final String penetrationColor;
  final VoidCallback? metricsCardButtonMethod;
  final String viewLevel; // 'MTD', 'YTD', or 'ITD'
  final Function(String dataType, GlobalKey anchorKey)? onDrilldownClick;

  const PerformanceMetricsGridView({
    super.key,
    required this.newBusinessApp,
    required this.requests,
    required this.writtenPremium,
    required this.inforcePolicy,
    required this.lossRatio,
    required this.penetration,
    required this.newBusinessAppColor,
    required this.requestsColor,
    required this.writtenPremiumColor,
    required this.inforcePolicyColor,
    required this.lossRatioColor,
    required this.penetrationColor,
    this.metricsCardButtonMethod,
    required this.viewLevel,
    this.onDrilldownClick,
  });

  /// Calculate Loss Ratio color based on percentage value
  /// Less than 60% = Green, 61%–69% = Orange, 70% and above = Red
  String _calculateLossRatioColor(String lossRatioValue) {
    // Remove % sign and any whitespace
    final cleanValue = lossRatioValue.replaceAll('%', '').trim();
    
    // Handle special cases like "?" or empty strings
    if (cleanValue.isEmpty || cleanValue == '?' || cleanValue == '-') {
      return lossRatioColor; // Use default color
    }
    
    // Try to parse the numeric value
    final numValue = double.tryParse(cleanValue);
    if (numValue == null) {
      return lossRatioColor; // Use default color if can't parse
    }
    
    // Apply color coding logic
    if (numValue < 60) {
      return 'GREEN';
    } else if (numValue >= 61 && numValue <= 69) {
      return 'ORANGE';
    } else if (numValue >= 70) {
      return 'RED';
    }
    
    return lossRatioColor; // Fallback to default
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final height = constraints.maxHeight;
        final isNarrow = width < 700;
        final scale = width < 560 ? 0.65 : (isNarrow ? 0.75 : 0.8);
        
        // Calculate aspect ratio based on available height to fill the space
        // We have 3 rows, so each row should take (height - 2*mainAxisSpacing) / 3
        // Aspect ratio = width / height
        final mainAxisSpacing = 6.0;
        final crossAxisSpacing = 6.0;
        
        double aspectRatio;
        if (height.isFinite && height > 0) {
          final availableHeight = height - (2 * mainAxisSpacing); // 2 gaps between 3 rows
          final rowHeight = availableHeight / 3;
          final tileWidth = (width - crossAxisSpacing) / 2; // 2 columns with 1 gap
          aspectRatio = tileWidth / rowHeight;
          
          // Ensure aspect ratio is reasonable (between 1.0 and 3.0)
          if (!aspectRatio.isFinite || aspectRatio <= 0 || aspectRatio > 3.0) {
            aspectRatio = isNarrow ? 1.8 : 2.0;
          }
        } else {
          // Fallback if height is not available
          aspectRatio = isNarrow ? 1.8 : 2.0;
        }

        return GridView.count(
          crossAxisCount: 2,
          crossAxisSpacing: crossAxisSpacing,
          mainAxisSpacing: mainAxisSpacing,
          childAspectRatio: aspectRatio,
          shrinkWrap: false,
          physics: const NeverScrollableScrollPhysics(),
          children: [
            _MetricTile(
              key: ValueKey('nbc_$viewLevel'),
              anchorKey: GlobalKey(),
              icon: Icons.edit_document,
              iconAsset: 'assets/images/new_buisness_apps.png',
              iconColor: AppColors.iconBlue,
              value: newBusinessApp,
              label: 'New Business Apps',
              colorString: newBusinessAppColor,
              scale: scale,
              onTap: onDrilldownClick != null
                  ? (anchorKey) {
                      onDrilldownClick!('NBC', anchorKey);
                    }
                  : null,
            ),
            _MetricTile(
              key: ValueKey('lr_$viewLevel'),
              icon: Icons.diamond_outlined,
              iconAsset: 'assets/images/loss_ratio_icon.png',
              iconColor: AppColors.iconBlue,
              value: '$lossRatio%',
              label: 'Loss Ratio',
              colorString: _calculateLossRatioColor(lossRatio),
              scale: scale,
            ),
            _MetricTile(
              key: ValueKey('wp_$viewLevel'),
              anchorKey: GlobalKey(),
              icon: Icons.shield,
              iconAsset: 'assets/images/written_premium_icon.png',
              iconColor: AppColors.iconBlue,
              value: writtenPremium,
              label: 'Written Premium',
              colorString: writtenPremiumColor,
              scale: scale,
              onTap: onDrilldownClick != null
                  ? (anchorKey) {
                      onDrilldownClick!('WP', anchorKey);
                    }
                  : null,
            ),
            _MetricTile(
              key: ValueKey('pif_$viewLevel'),
              anchorKey: GlobalKey(),
              icon: Icons.description,
              iconAsset: 'assets/images/inforce_policy_count.png',
              iconColor: AppColors.iconBlue,
              value: inforcePolicy,
              label: 'Inforce Policy Count',
              colorString: inforcePolicyColor,
              scale: scale,
              onTap: onDrilldownClick != null && viewLevel == 'MTD'
                  ? (anchorKey) {
                      onDrilldownClick!('PIF', anchorKey);
                    }
                  : null,
            ),
            _MetricTile(
              key: ValueKey('rqc_$viewLevel'),
              anchorKey: GlobalKey(),
              icon: Icons.grid_view,
              iconAsset: 'assets/images/requotes_icon.png',
              iconColor: AppColors.iconBlue,
              value: requests,
              label: 'Requotes',
              colorString: requestsColor,
              scale: scale,
              onTap: onDrilldownClick != null
                  ? (anchorKey) {
                      onDrilldownClick!('RQC', anchorKey);
                    }
                  : null,
            ),
            _MetricTile(
              key: ValueKey('pen_$viewLevel'),
              icon: Icons.analytics_outlined,
              iconAsset: 'assets/images/loss_pentration.png',
              iconColor: AppColors.iconBlue,
              value: penetration == '?' ? penetration : '$penetration%',
              label: 'Penetration',
              colorString: penetrationColor,
              scale: scale,
            ),
          ],
        );
      },
    );
  }
}


class _MetricTile extends StatelessWidget {
  final IconData icon;
  final String? iconAsset;
  final Widget? customIcon;
  final Color iconColor;
  final String value;
  final String label;
  final String colorString;
  final GlobalKey? anchorKey;
  final Function(GlobalKey)? onTap;
  final double scale;

  const _MetricTile({
    super.key,
    this.anchorKey,
    required this.icon,
    this.iconAsset,
    this.customIcon,
    required this.iconColor,
    required this.value,
    required this.label,
    required this.colorString,
    this.onTap,
    this.scale = 1.0,
  });

  // Color transition logic - ONLY used for Loss Ratio tile
  // All other tiles use grey color by default
  Color _getColorFromString(String value) {
    switch (value.toUpperCase()) {
      case 'GREEN':
        return AppColors.green;
      case 'YELLOW':
        return AppColors.yellow;
      case 'ORANGE':
        return AppColors.warning;
      case 'RED':
        return AppColors.red;
      default:
        return AppColors.valueBlue;
    }
  }

  @override
  Widget build(BuildContext context) {
    // Comment out color transition for all tiles except Loss Ratio
    // For Loss Ratio, use the colorString logic; for all others, use grey
    final valueColor = label == 'Loss Ratio' 
        ? _getColorFromString(colorString)
        : AppColors.iconBlue;
    // final valueColor = label == 'Loss Ratio' 
    //     ? _getColorFromString(colorString)
    //     : AppColors.accentIconBlue;

    Widget content = Container(
      key: anchorKey,
      padding: EdgeInsets.symmetric(horizontal: 10 * scale, vertical: 8 * scale),
      decoration: BoxDecoration(
        color: iconColor.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
        border: Border.all(color: iconColor.withValues(alpha: 0.15)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: 4 * scale),
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize13(context) * scale * 1.2,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w400,
                      height: 1.1,
                    ),
                  ),
                ),
              ),
              if (onTap != null)
                Icon(
                  Icons.pie_chart,
                  size: AppDimensions.iconSize18(context) * scale * 1.0,
                  color: iconColor.withValues(alpha: 0.95),
                ),
            ],
          ),
          SizedBox(height: 4 * scale),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Flexible(
                child: Padding(
                  padding: EdgeInsets.only(right: 4 * scale),
                  child: Text(
                    value,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize30(context) * scale * 1.5,
                      fontWeight: FontWeight.bold,
                      color: valueColor,
                      height: 1.0,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
              Builder(
                builder: (context) {
                  final iconSize = AppDimensions.iconSize60(context) * scale * 1.0;
                  if (customIcon != null) {
                    return SizedBox(
                      width: iconSize,
                      height: iconSize,
                      child: customIcon,
                    );
                  }
                  return iconAsset != null
                      ? iconAsset!.contains('written_premium_icon')
                          ? Image.asset(
                              iconAsset!,
                              width: iconSize * 1.2,
                              height: iconSize * 1.2,
                              fit: BoxFit.contain,
                            )
                          : Image.asset(
                              iconAsset!,
                              width: iconSize,
                              height: iconSize,
                              fit: BoxFit.contain,
                            )
                      : Icon(
                          icon,
                          size: iconSize,
                          color: iconColor.withValues(alpha: 0.95),
                        );
                },
              ),
            ],
          ),
        ],
      ),
    );

    if (onTap != null && anchorKey != null) {
      return GestureDetector(
        onTap: () => onTap!(anchorKey!),
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          child: content,
        ),
      );
    }

    return content;
  }
}