import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';
import '../../core/constants/app_assets.dart';
import '../../core/constants/app_strings.dart';
import '../../core/themes/app_dimensions.dart';
import '../../core/themes/text_styles.dart';
import '../models/call_plan_week_summary.dart';

/// Sidebar list of weeks that already have call plan data.
class ExistingCallPlansPanel extends StatelessWidget {
  final List<CallPlanWeekSummary> weeks;
  final bool isLoading;
  final double? maxHeight;
  final ValueChanged<CallPlanWeekSummary> onEditWeek;

  const ExistingCallPlansPanel({
    super.key,
    required this.weeks,
    required this.isLoading,
    this.maxHeight,
    required this.onEditWeek,
  });

  @override
  Widget build(BuildContext context) {
    final radius = AppDimensions.radius12(context);

    final listPadding = EdgeInsets.fromLTRB(
      AppDimensions.spaceMd(context),
      AppDimensions.spaceMd(context),
      AppDimensions.spaceMd(context),
      AppDimensions.spaceRg(context),
    );

    Widget buildWeeksList() {
      final list = Column(
        children: [
          for (var i = 0; i < weeks.length; i++) ...[
            if (i > 0) SizedBox(height: AppDimensions.spaceSm(context)),
            _ExistingCallPlanRow(
              week: weeks[i],
              onEdit: () => onEditWeek(weeks[i]),
            ),
          ],
        ],
      );

      if (maxHeight == null) {
        return Padding(padding: listPadding, child: list);
      }

      return Flexible(
        child: SingleChildScrollView(
          padding: listPadding,
          child: list,
        ),
      );
    }

    return Container(
      width: AppDimensions.width300(context),
      constraints: maxHeight != null
          ? BoxConstraints(maxHeight: maxHeight!)
          : null,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(radius),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.06),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            const _ExistingCallPlansHeader(),
            if (isLoading)
              Padding(
                padding: EdgeInsets.symmetric(
                  vertical: AppDimensions.spaceLg(context),
                ),
                child: const Center(child: CircularProgressIndicator()),
              )
            else if (weeks.isEmpty)
              Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceMd(context),
                  vertical: AppDimensions.spaceLg(context),
                ),
                child: Text(
                  AppStrings.noCallPlanCreated,
                  style: AppTextStyles.bodySmall(context).copyWith(
                    color: AppColors.textSecondary,
                    fontStyle: FontStyle.italic,
                  ),
                  textAlign: TextAlign.center,
                ),
              )
            else
              buildWeeksList(),
          ],
        ),
      ),
    );
  }
}

class _ExistingCallPlansHeader extends StatelessWidget {
  const _ExistingCallPlansHeader();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceMd(context),
        vertical: AppDimensions.spaceSm(context) + AppDimensions.spaceXs(context),
      ),
      color: AppColors.primaryBlueDark,
      alignment: Alignment.center,
      child: Text(
        AppStrings.existingCallPlans,
        textAlign: TextAlign.center,
        style: AppTextStyles.bodyMedium(context).copyWith(
          color: AppColors.white,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}

class _ExistingCallPlanRow extends StatelessWidget {
  final CallPlanWeekSummary week;
  final VoidCallback onEdit;

  const _ExistingCallPlanRow({
    required this.week,
    required this.onEdit,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        _CallPlanSidebarEditButton(onPressed: onEdit),
        SizedBox(width: AppDimensions.spaceSm(context)),
        Expanded(
          child: Container(
            height: AppDimensions.height28(context),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppColors.datePillBackground,
              borderRadius:
                  BorderRadius.circular(AppDimensions.radius4(context)),
            ),
            child: Text(
              week.dateRangeLabel,
              style: AppTextStyles.bodyMedium(context).copyWith(
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ),
      ],
    );
  }
}

/// Circular edit control: blue icon always visible; hover scales up slightly.
class _CallPlanSidebarEditButton extends StatefulWidget {
  final VoidCallback onPressed;

  const _CallPlanSidebarEditButton({required this.onPressed});

  @override
  State<_CallPlanSidebarEditButton> createState() =>
      _CallPlanSidebarEditButtonState();
}

class _CallPlanSidebarEditButtonState extends State<_CallPlanSidebarEditButton> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final size =
        AppDimensions.width32(context) + AppDimensions.spaceXs(context);
    const borderColor = AppColors.accentIconBlue;
    const iconBlue = AppColors.primaryBlueDark;

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: widget.onPressed,
        child: AnimatedScale(
          scale: _hovered ? 1.12 : 1.0,
          duration: const Duration(milliseconds: 150),
          curve: Curves.easeOut,
          child: Container(
            width: size,
            height: size,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.white,
              border: Border.all(
                color: borderColor,
                width: 1.5,
              ),
              boxShadow: _hovered
                  ? [
                      BoxShadow(
                        color: borderColor.withValues(alpha: 0.35),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ]
                  : null,
            ),
            child: Padding(
              padding: EdgeInsets.all(AppDimensions.spaceXs(context)),
              child: ColorFiltered(
                colorFilter: const ColorFilter.mode(
                  iconBlue,
                  BlendMode.srcIn,
                ),
                child: Image.asset(
                  AppAssets.callPlanEdit,
                  fit: BoxFit.contain,
                  filterQuality: FilterQuality.high,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
