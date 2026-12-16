import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Custom button widget
class CustomButton extends StatelessWidget {
  final String text;
  final VoidCallback? onPressed;
  final bool isLoading;
  final bool isOutlined;
  final Color? backgroundColor;
  final Color? textColor;
  final IconData? icon;
  final double? borderRadius;
  final EdgeInsetsGeometry? padding;
  final Widget? leading;

  const CustomButton({
    super.key,
    required this.text,
    this.onPressed,
    this.isLoading = false,
    this.isOutlined = false,
    this.backgroundColor,
    this.textColor,
    this.icon,
    this.borderRadius,
    this.padding,
    this.leading,
  });

  @override
  Widget build(BuildContext context) {
    final borderRadiusValue = borderRadius ?? AppDimensions.radius8(context);
    
    final buttonChild = isLoading
        ? SizedBox(
            height: AppDimensions.height20(context),
            width: AppDimensions.height20(context),
            child: const CircularProgressIndicator(strokeWidth: 2),
          )
        : leading ?? (icon == null
            ? Text(text)
            : Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    icon,
                    size: AppDimensions.iconSize18(context),
                    color: textColor,
                  ),
                  SizedBox(width: AppDimensions.spaceSm(context)),
                  Text(
                    text,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ));

    if (isOutlined) {
      return OutlinedButton(
        onPressed: isLoading ? null : onPressed,
        style: OutlinedButton.styleFrom(
          padding: padding ?? AppDimensions.padding20(context),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(borderRadiusValue),
          ),
        ),
        child: isLoading
            ? SizedBox(
                height: AppDimensions.height20(context),
                width: AppDimensions.height20(context),
                child: const CircularProgressIndicator(strokeWidth: 2),
              )
            : Text(text),
      );
    }

    return FilledButton(
      onPressed: isLoading ? null : onPressed,
      style: FilledButton.styleFrom(
        padding: padding ?? AppDimensions.padding20(context),
        backgroundColor: backgroundColor,
        foregroundColor: textColor,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(borderRadiusValue),
        ),
      ),
      child: isLoading
          ? SizedBox(
              height: AppDimensions.height20(context),
              width: AppDimensions.height20(context),
              child: const CircularProgressIndicator(
                strokeWidth: 2,
                color: AppColors.white,
              ),
            )
          : buttonChild,
    );
  }
}
