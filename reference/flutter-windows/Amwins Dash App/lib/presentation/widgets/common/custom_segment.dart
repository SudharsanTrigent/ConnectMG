import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

class CustomSegment extends StatefulWidget {
  final List<String> values;
  final ValueChanged<int>? onChange;
  final int initialIndex;
  final Color? activeColor;
  final Color? inactiveColor;
  final Color? activeTextColor;
  final Color? inactiveTextColor;
  final Color? backgroundColor;
  final double? borderRadius;
  final EdgeInsets? padding;
  final EdgeInsets? margin;
  final TextStyle? textStyle;
  final TextStyle? activeTextStyle;
  final bool isSwitchEnabled;

  const CustomSegment({
    super.key,
    required this.values,
    this.onChange,
    this.initialIndex = 0,
    this.activeColor,
    this.inactiveColor,
    this.activeTextColor,
    this.inactiveTextColor,
    this.backgroundColor,
    this.borderRadius,
    this.padding,
    this.margin,
    this.textStyle,
    this.activeTextStyle,
    this.isSwitchEnabled = true,
  });

  @override
  State<CustomSegment> createState() => _CustomSegmentState();
}

class _CustomSegmentState extends State<CustomSegment> {
  late int _selectedIndex;

  @override
  void initState() {
    super.initState();
    _selectedIndex = widget.initialIndex;
  }

  @override
  void didUpdateWidget(covariant CustomSegment oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialIndex != widget.initialIndex &&
        widget.initialIndex != _selectedIndex) {
      _selectedIndex = widget.initialIndex;
    }
  }

  void _handlePress(int index) {
    if (!widget.isSwitchEnabled) {
      widget.onChange?.call(index);
      return;
    }
    setState(() {
      _selectedIndex = index;
    });
    widget.onChange?.call(index);
  }

  @override
  Widget build(BuildContext context) {
    // Default theme values
    Theme.of(context);
    final backgroundColor = widget.backgroundColor ?? AppColors.grey200;
    final segmentInset = 2.0;
    final activeTextColor = widget.activeTextColor ?? AppColors.white;
    final inactiveTextColor = widget.inactiveTextColor ?? AppColors.grey700;
    final borderRadius = widget.borderRadius ?? AppDimensions.radius6(context);
    final padding = widget.padding ?? AppDimensions.paddingV6(context);

    return Container(
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(borderRadius),
      ),
      padding: const EdgeInsets.all(2),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final segmentWidth =
              (constraints.maxWidth - segmentInset * 2) /
                  widget.values.length;
          return Stack(
            children: [
              AnimatedPositioned(
                duration: const Duration(milliseconds: 200),
                curve: Curves.easeInOut,
                left: segmentInset + (segmentWidth * _selectedIndex),
                top: segmentInset,
                bottom: segmentInset,
                child: Container(
                  width: segmentWidth,
                  decoration: BoxDecoration(
                    color: AppColors.primaryBlue,
                    borderRadius: BorderRadius.circular(borderRadius - 2),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.black.withValues(alpha: 0.08),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                ),
              ),
              Row(
                children: List.generate(widget.values.length, (index) {
                  final isActive = index == _selectedIndex;
                  return Expanded(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => _handlePress(index),
                      child: Padding(
                        padding: padding,
                        child: Center(
                          child: Text(
                            widget.values[index],
                            style: (widget.activeTextStyle ??
                                    TextStyle(
                                      fontSize: AppDimensions.fontSize11(context),
                                      fontWeight: FontWeight.w500,
                                      color: isActive
                                          ? activeTextColor
                                          : inactiveTextColor,
                                    )),
                          ),
                        ),
                      ),
                    ),
                  );
                }),
              ),
            ],
          );
        },
      ),
    );
  }
}
