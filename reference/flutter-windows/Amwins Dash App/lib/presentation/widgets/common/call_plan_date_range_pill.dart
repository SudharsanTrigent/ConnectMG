import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../../core/themes/text_styles.dart';

class CallPlanDateRangePill extends StatelessWidget {
  final String dateRange;
  final VoidCallback onPrevWeek;
  final VoidCallback onNextWeek;
  final Color? chevronBackgroundColor;
  final Color? chevronIconColor;
  final Color? dateBackgroundColor;

  const CallPlanDateRangePill({
    super.key,
    required this.dateRange,
    required this.onPrevWeek,
    required this.onNextWeek,
    this.chevronBackgroundColor,
    this.chevronIconColor,
    this.dateBackgroundColor,
  });

  @override
  Widget build(BuildContext context) {
    final chevronBg = chevronBackgroundColor ?? AppColors.iconBackground;
    final chevronIcon = chevronIconColor ?? AppColors.accentIconBlue;
    final dateBg = dateBackgroundColor ?? AppColors.datePillBackground;

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceSm(context),
        vertical: AppDimensions.spaceXs(context),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _buildChevronButton(
            context,
            icon: Icons.chevron_left,
            onTap: onPrevWeek,
            backgroundColor: chevronBg,
            iconColor: chevronIcon,
          ),
          Container(
            width: AppDimensions.width150(context),
            height: AppDimensions.height28(context),
            margin:
                EdgeInsets.symmetric(horizontal: AppDimensions.spaceMd(context)),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
              color: dateBg,
            ),
            child: Text(
              dateRange,
              style: AppTextStyles.bodyMedium(context).copyWith(
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          _buildChevronButton(
            context,
            icon: Icons.chevron_right,
            onTap: onNextWeek,
            backgroundColor: chevronBg,
            iconColor: chevronIcon,
          ),
        ],
      ),
    );
  }

  Widget _buildChevronButton(
    BuildContext context, {
    required IconData icon,
    required VoidCallback onTap,
    required Color backgroundColor,
    required Color iconColor,
  }) {
    final size = AppDimensions.width24(context) + AppDimensions.spaceSm(context);
    return Material(
      color: backgroundColor,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(
          width: size,
          height: size,
          child: Icon(
            icon,
            size: AppDimensions.iconSize20(context),
            color: iconColor,
          ),
        ),
      ),
    );
  }
}
