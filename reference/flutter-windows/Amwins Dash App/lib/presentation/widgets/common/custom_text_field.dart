import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Custom text field widget
class CustomTextField extends StatelessWidget {
  final TextEditingController controller;
  final String? labelText;
  final String? hintText;
  final IconData? prefixIcon;
  final Widget? suffixIcon;
  final bool obscureText;
  final TextInputType? keyboardType;
  final String? Function(String?)? validator;
  final int? maxLines;
  final bool expands;
  final ValueChanged<String>? onChanged;
  final InputBorder? border;
  final EdgeInsetsGeometry? contentPadding;

  const CustomTextField({
    super.key,
    required this.controller,
    this.labelText,
    this.hintText,
    this.prefixIcon,
    this.suffixIcon,
    this.obscureText = false,
    this.keyboardType,
    this.validator,
    this.maxLines = 1,
    this.expands = false,
    this.onChanged,
    this.border,
    this.contentPadding,
  });

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      decoration: InputDecoration(
        labelText: labelText,
        hintText: hintText,
        prefixIcon: prefixIcon != null ? Icon(prefixIcon) : null,
        suffixIcon: suffixIcon,
        border: border ?? const OutlineInputBorder(),
        contentPadding: contentPadding ?? AppDimensions.padding12(context),
        hintStyle: TextStyle(
          fontSize: AppDimensions.fontSize14(context),
          color: AppColors.textMuted,
        ),
      ),
      style: TextStyle(
        fontSize: AppDimensions.fontSize14(context),
        color: AppColors.textBlack87,
      ),
      obscureText: obscureText,
      keyboardType: keyboardType,
      validator: validator,
      maxLines: maxLines,
      expands: expands,
      onChanged: onChanged,
    );
  }
}
