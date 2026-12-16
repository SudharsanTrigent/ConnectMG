import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/core/utils/date_helper.dart';
import 'package:dash/presentation/widgets/common/custom_segment.dart';
import 'package:dash/presentation/widgets/common/performance_metrics_gridview_widget.dart';
import 'package:flutter/material.dart';

class PerformanceMetricsCard extends StatefulWidget {
  final String monthlyNewBusinessApp;
  final String monthlyRequests;
  final String monthlyWrittenPremium;
  final String monthlyInforcePolicy;
  final String monthlyLossRatio;
  final String monthlyPenetration;
  final String monthlyNewBusinessAppColor;
  final String monthlyRequestsColor;
  final String monthlyWrittenPremiumColor;
  final String monthlyInforcePolicyColor;
  final String monthlyLossRatioColor;
  final String monthlyPenetrationColor;
  
  final String ytdNewBusinessApp;
  final String ytdRequests;
  final String ytdWrittenPremium;
  final String ytdInforcePolicy;
  final String ytdLossRatio;
  final String ytdPenetration;
  final String ytdNewBusinessAppColor;
  final String ytdRequestsColor;
  final String ytdWrittenPremiumColor;
  final String ytdInforcePolicyColor;
  final String ytdLossRatioColor;
  final String ytdPenetrationColor;
  
  final String itdNewBusinessApp;
  final String itdRequests;
  final String itdWrittenPremium;
  final String itdInforcePolicy;
  final String itdLossRatio;
  final String itdPenetration;
  final String itdNewBusinessAppColor;
  final String itdRequestsColor;
  final String itdWrittenPremiumColor;
  final String itdInforcePolicyColor;
  final String itdLossRatioColor;
  final String itdPenetrationColor;
  
  final String reportDate;
  final VoidCallback? metricsCardButtonMethod;
  final String? screenType; // 'home' or 'summary'
  final Function(String dataType, String viewLevel, GlobalKey anchorKey)? onDrilldownClick;

  const PerformanceMetricsCard({
    super.key,
    required this.monthlyNewBusinessApp,
    required this.monthlyRequests,
    required this.monthlyWrittenPremium,
    required this.monthlyInforcePolicy,
    required this.monthlyLossRatio,
    required this.monthlyPenetration,
    required this.monthlyNewBusinessAppColor,
    required this.monthlyRequestsColor,
    required this.monthlyWrittenPremiumColor,
    required this.monthlyInforcePolicyColor,
    required this.monthlyLossRatioColor,
    required this.monthlyPenetrationColor,
    required this.ytdNewBusinessApp,
    required this.ytdRequests,
    required this.ytdWrittenPremium,
    required this.ytdInforcePolicy,
    required this.ytdLossRatio,
    required this.ytdPenetration,
    required this.ytdNewBusinessAppColor,
    required this.ytdRequestsColor,
    required this.ytdWrittenPremiumColor,
    required this.ytdInforcePolicyColor,
    required this.ytdLossRatioColor,
    required this.ytdPenetrationColor,
    required this.itdNewBusinessApp,
    required this.itdRequests,
    required this.itdWrittenPremium,
    required this.itdInforcePolicy,
    required this.itdLossRatio,
    required this.itdPenetration,
    required this.itdNewBusinessAppColor,
    required this.itdRequestsColor,
    required this.itdWrittenPremiumColor,
    required this.itdInforcePolicyColor,
    required this.itdLossRatioColor,
    required this.itdPenetrationColor,
    required this.reportDate,
    this.metricsCardButtonMethod,
    this.screenType,
    this.onDrilldownClick,
  });

  @override
  State<PerformanceMetricsCard> createState() =>
      _PerformanceMetricsCardState();
}

class _PerformanceMetricsCardState
    extends State<PerformanceMetricsCard> {

  int selectedIndex = 0;
  final PageController _pageController = PageController();
  final DateHelper _dateHelper = DateHelper();

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _onSegmentChange(int index) {
    setState(() => selectedIndex = index);

    _pageController.animateToPage(
      index,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeInOut,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppDimensions.padding20(context),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.06),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // HEADER
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Performance Metrics',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize16(context),
                  fontWeight: FontWeight.w600,
                  color: AppColors.textBlack87,
                ),
              ),
              Flexible(
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    maxWidth: AppDimensions.width260(context),
                  ),
                  child: CustomSegment(
                    values: ['Monthly', 'YTD', 'ITD'],
                    initialIndex: selectedIndex,
                    onChange: _onSegmentChange,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // GRID CAROUSEL
          Expanded(
            child: PageView(
              physics: NeverScrollableScrollPhysics(),
              controller: _pageController,
              onPageChanged: (index) {
                setState(() => selectedIndex = index);
              },
              children: [
                _buildMonthlyGrid(),
                _buildYTDGrid(),
                _buildITDGrid(),
              ],
            ),
          ),

          const SizedBox(height: 12),

          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'As of ${_dateHelper.formatDateForDisplay(widget.reportDate)}',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize11(context),
                    color: AppColors.textMuted,
                  ),
                ),
              ),
              Expanded(
                child: ElevatedButton(
                  onPressed: widget.metricsCardButtonMethod,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryBlue,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius4(context),
                      ),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        widget.screenType == 'summary' 
                            ? Icons.edit_note 
                            : Icons.list,
                        color: AppColors.white,
                        size: AppDimensions.iconSize18(context),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        widget.screenType == 'summary' 
                            ? 'Notes' 
                            : 'View Call Plan',
                        style: TextStyle(
                          color: AppColors.white,
                          fontSize: AppDimensions.fontSize14(context),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

        ],
      ),
    );
  }

  // ================= GRID CALLS =================

  Widget _buildMonthlyGrid() {
    return PerformanceMetricsGridView(
      newBusinessApp: widget.monthlyNewBusinessApp,
      requests: widget.monthlyRequests,
      writtenPremium: widget.monthlyWrittenPremium,
      inforcePolicy: widget.monthlyInforcePolicy,
      lossRatio: widget.monthlyLossRatio,
      penetration: widget.monthlyPenetration,
      newBusinessAppColor: widget.monthlyNewBusinessAppColor,
      requestsColor: widget.monthlyRequestsColor,
      writtenPremiumColor: widget.monthlyWrittenPremiumColor,
      inforcePolicyColor: widget.monthlyInforcePolicyColor,
      lossRatioColor: widget.monthlyLossRatioColor,
      penetrationColor: widget.monthlyPenetrationColor,
      metricsCardButtonMethod: widget.metricsCardButtonMethod,
      viewLevel: 'MTD',
      onDrilldownClick: widget.onDrilldownClick != null
          ? (dataType, anchorKey) {
              widget.onDrilldownClick!(dataType, 'MTD', anchorKey);
            }
          : null,
    );
  }

  Widget _buildYTDGrid() {
    return PerformanceMetricsGridView(
      newBusinessApp: widget.ytdNewBusinessApp,
      requests: widget.ytdRequests,
      writtenPremium: widget.ytdWrittenPremium,
      inforcePolicy: widget.ytdInforcePolicy,
      lossRatio: widget.ytdLossRatio,
      penetration: widget.ytdPenetration,
      newBusinessAppColor: widget.ytdNewBusinessAppColor,
      requestsColor: widget.ytdRequestsColor,
      writtenPremiumColor: widget.ytdWrittenPremiumColor,
      inforcePolicyColor: widget.ytdInforcePolicyColor,
      lossRatioColor: widget.ytdLossRatioColor,
      penetrationColor: widget.ytdPenetrationColor,
      metricsCardButtonMethod: widget.metricsCardButtonMethod,
      viewLevel: 'YTD',
      onDrilldownClick: widget.onDrilldownClick != null
          ? (dataType, anchorKey) {
              widget.onDrilldownClick!(dataType, 'YTD', anchorKey);
            }
          : null,
    );
  }

  Widget _buildITDGrid() {
    return PerformanceMetricsGridView(
      newBusinessApp: widget.itdNewBusinessApp,
      requests: widget.itdRequests,
      writtenPremium: widget.itdWrittenPremium,
      inforcePolicy: widget.itdInforcePolicy,
      lossRatio: widget.itdLossRatio,
      penetration: widget.itdPenetration,
      newBusinessAppColor: widget.itdNewBusinessAppColor,
      requestsColor: widget.itdRequestsColor,
      writtenPremiumColor: widget.itdWrittenPremiumColor,
      inforcePolicyColor: widget.itdInforcePolicyColor,
      lossRatioColor: widget.itdLossRatioColor,
      penetrationColor: widget.itdPenetrationColor,
      metricsCardButtonMethod: widget.metricsCardButtonMethod,
      viewLevel: 'ITD',
      onDrilldownClick: widget.onDrilldownClick != null
          ? (dataType, anchorKey) {
              widget.onDrilldownClick!(dataType, 'ITD', anchorKey);
            }
          : null,
    );
  }
}
