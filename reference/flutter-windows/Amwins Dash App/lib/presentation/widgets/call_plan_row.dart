import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/themes/app_dimensions.dart';
import '../../core/themes/text_styles.dart';
import 'common/custom_button.dart';
import 'common/call_plan_date_range_pill.dart';

class CallPlanToolbarAction {
  final String label;
  final IconData icon;
  final String? assetPath;
  final VoidCallback? onPressed;
  final bool enabled;

  const CallPlanToolbarAction({
    required this.label,
    required this.icon,
    this.assetPath,
    this.onPressed,
    this.enabled = true,
  });
}

class CallPlanRow extends StatelessWidget {
  final String dateRange;
  final VoidCallback onPrevWeek;
  final VoidCallback onNextWeek;
  final List<CallPlanToolbarAction> actions;

  const CallPlanRow({
    super.key,
    required this.dateRange,
    required this.onPrevWeek,
    required this.onNextWeek,
    required this.actions,
  });

  @override
  Widget build(BuildContext context) {
    final gap = AppDimensions.spaceSm(context);
    final buttonWidth =
        AppDimensions.width150(context) * 0.68 + AppDimensions.spaceMd(context);

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        CallPlanDateRangePill(
          dateRange: dateRange,
          onPrevWeek: onPrevWeek,
          onNextWeek: onNextWeek,
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < actions.length; i++) ...[
              if (i > 0) SizedBox(width: gap),
              SizedBox(
                width: buttonWidth,
                height: AppDimensions.buttonHeight(context),
                child: CustomButton(
                  text: actions[i].label,
                  onPressed: actions[i].enabled ? actions[i].onPressed : null,
                  backgroundColor: actions[i].enabled
                      ? AppColors.primaryBlueDark
                      : AppColors.datePillBackground,
                  textColor: actions[i].enabled
                      ? AppColors.white
                      : AppColors.textSecondary,
                  icon: actions[i].icon,
                  borderRadius: AppDimensions.radius8(context),
                  padding: EdgeInsets.symmetric(
                    horizontal: AppDimensions.spaceMd(context),
                    vertical: AppDimensions.spaceXs(context),
                  ),
                  leading: actions[i].assetPath == null
                      ? null
                      : Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Image.asset(
                              actions[i].assetPath!,
                              width: AppDimensions.iconSize18(context),
                              height: AppDimensions.iconSize18(context),
                              fit: BoxFit.contain,
                            ),
                            SizedBox(width: AppDimensions.spaceSm(context)),
                            Text(
                              actions[i].label,
                              style: AppTextStyles.bodyMedium(context).copyWith(
                                fontWeight: FontWeight.w400,
                                color: actions[i].enabled
                                    ? AppColors.white
                                    : AppColors.textSecondary,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                ),
              ),
            ],
          ],
        ),
      ],
    );
  }
}
