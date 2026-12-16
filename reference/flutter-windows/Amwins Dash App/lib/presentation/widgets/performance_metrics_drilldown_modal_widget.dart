import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';

/// Chart data item for pie chart
class ChartDataItem {
  final String name; // Prefix/Program name
  final double value;

  ChartDataItem({required this.name, required this.value});
}

/// Modal widget to show performance metrics drilldown with pie chart
class PerformanceMetricsDrilldownModalWidget {
  /// Show drilldown modal with pie chart
  static Future<void> show({
    required BuildContext context,
    required String chartTitle,
    required List<ChartDataItem> chartData,
    GlobalKey? anchorKey,
  }) async {
    if (chartData.isEmpty) {
      // Show message if no data
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Center(
            child: Text(
              'No drilldown data available',
              style: TextStyle(
                color: AppColors.error,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          backgroundColor: const Color(0xFFF7FAFD),
          behavior: SnackBarBehavior.fixed,
        ),
      );
      return;
    }

    // Modal dimensions - increased size to accommodate larger pie chart
    const double modalWidth = 450;
    const double modalHeight = 300;

    return showDialog(
      context: context,
      barrierDismissible: true,
      barrierColor: Colors.black.withValues(alpha: 0.3),
      builder: (BuildContext context) {
        return _DrilldownModalContent(
          chartTitle: chartTitle,
          chartData: chartData,
          modalWidth: modalWidth,
          modalHeight: modalHeight,
        );
      },
    );
  }
}

/// Internal widget that handles the modal content
class _DrilldownModalContent extends StatelessWidget {
  final String chartTitle;
  final List<ChartDataItem> chartData;
  final double modalWidth;
  final double modalHeight;

  const _DrilldownModalContent({
    required this.chartTitle,
    required this.chartData,
    required this.modalWidth,
    required this.modalHeight,
  });

  // Chart colors - diverse palette for better differentiation
  static const List<Color> _chartColors = [
    Color(0xFF0069aa), // Primary blue
    Color(0xFF4CAF50), // Green
    Color(0xFFFF9800), // Orange
    Color(0xFF9C27B0), // Purple
    Color(0xFFF44336), // Red
    Color(0xFF00BCD4), // Cyan
    Color(0xFFFFEB3B), // Yellow
    Color(0xFF795548), // Brown
    Color(0xFF607D8B), // Blue Grey
    Color(0xFFE91E63), // Pink
    Color(0xFF009688), // Teal
    Color(0xFF3F51B5), // Indigo
    Color(0xFFFF5722), // Deep Orange
    Color(0xFF8BC34A), // Light Green
    Color(0xFF673AB7), // Deep Purple
  ];

  @override
  Widget build(BuildContext context) {
    return Center(
          child: Material(
            color: Colors.transparent,
            elevation: 8,
            child: Container(
              width: modalWidth,
              height: modalHeight,
              decoration: BoxDecoration(
                color: AppColors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.black.withValues(alpha: 0.2),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
            mainAxisSize: MainAxisSize.min,
                children: [
              // Header with title on left and close button on right
              Padding(
                padding: EdgeInsets.only(
                  left: AppDimensions.padding16(context).left,
                  right: AppDimensions.padding16(context).right,
                  top: AppDimensions.padding16(context).top,
                  bottom: AppDimensions.spaceSm(context),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(
                    child: Text(
                      '$chartTitle (by Program)',
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize16(context),
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                      ),
                        textAlign: TextAlign.left,
                      ),
                    ),
                    SizedBox(width: AppDimensions.spaceSm(context)),
                    IconButton(
                      padding: EdgeInsets.all(AppDimensions.spaceXs(context)),
                      constraints: const BoxConstraints(
                        minWidth: 32,
                        minHeight: 32,
                      ),
                      icon: Icon(
                        Icons.close,
                        color: AppColors.textPrimary,
                        size: AppDimensions.iconSize20(context),
                      ),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ],
                    ),
                  ),
                  // Chart and Legend
                  Expanded(
                    child: Padding(
                      padding: AppDimensions.padding16(context),
                      child: Row(
                        children: [
                          // Pie Chart
                          Expanded(
                            flex: 3, // Increased flex to give more space to chart
                            child: _buildPieChart(context),
                          ),
                          SizedBox(width: AppDimensions.spaceMd(context)),
                          // Legend with labels
                          Expanded(
                            flex: 1,
                            child: _buildLegend(context),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
    );
  }

  Widget _buildPieChart(BuildContext context) {
    // Prepare pie chart sections
    final sections = <PieChartSectionData>[];
    double total = chartData.fold(0.0, (sum, item) => sum + item.value);

    for (int i = 0; i < chartData.length; i++) {
      final item = chartData[i];
      final percentage = (item.value / total) * 100;
      final color = _chartColors[i % _chartColors.length];

      sections.add(
        PieChartSectionData(
          value: item.value,
          title: '',
          color: color,
          radius: 90, // Increased radius to make pie chart bigger
          showTitle: false,
        ),
      );
    }

    return PieChart(
      PieChartData(
        sections: sections,
        centerSpaceRadius: 0, // Remove white center - make it a full pie chart
        sectionsSpace: 2,
        startDegreeOffset: -90,
      ),
    );
  }

  Widget _buildLegend(BuildContext context) {
    double total = chartData.fold(0.0, (sum, item) => sum + item.value);
    
    return ListView.builder(
      shrinkWrap: true,
      itemCount: chartData.length,
      itemBuilder: (context, index) {
        final item = chartData[index];
        final percentage = (item.value / total) * 100;
        final color = _chartColors[index % _chartColors.length];
        
        return Padding(
          padding: EdgeInsets.only(bottom: AppDimensions.spaceXs(context)),
          child: Row(
            children: [
              // Color indicator
              Container(
                width: 12,
                height: 12,
                decoration: BoxDecoration(
                  color: color,
                  shape: BoxShape.circle,
                ),
              ),
              SizedBox(width: AppDimensions.spaceXs(context)),
              // Label and percentage
              Expanded(
                child: Text(
                  '${item.name}: ${percentage.toStringAsFixed(1)}%',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.w500,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
