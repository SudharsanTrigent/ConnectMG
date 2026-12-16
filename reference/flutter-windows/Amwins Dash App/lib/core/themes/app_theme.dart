import 'package:dash/core/constants/app_colors.dart';
import 'package:flutter/material.dart';

class AppTheme {
  static ThemeData get lightTheme {
    const primaryColor = AppColors.primary;
    const backgroundColor = AppColors.background;
    const borderColor = AppColors.border;
    const textPrimary = AppColors.textPrimary;
    const textMuted = AppColors.textMuted;

    return ThemeData(
      useMaterial3: true,

      // ----------------------------------------------------------------------
      // CORE COLORS (NO SEED)
      // ----------------------------------------------------------------------
      colorScheme: const ColorScheme.light(
        primary: primaryColor,
        surface: AppColors.white,
        background: backgroundColor,
        onPrimary: AppColors.white,
        onSurface: textPrimary,
      ),

      scaffoldBackgroundColor: backgroundColor,

      // ----------------------------------------------------------------------
      // DESKTOP COMFORT
      // ----------------------------------------------------------------------
      visualDensity: VisualDensity.comfortable,

      // ----------------------------------------------------------------------
      // TEXT
      // ----------------------------------------------------------------------
      textTheme: const TextTheme(
        bodyMedium: TextStyle(color: textPrimary),
        bodySmall: TextStyle(color: textMuted),
      ),

      // ----------------------------------------------------------------------
      // INPUTS
      // ----------------------------------------------------------------------
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.white,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: borderColor),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: borderColor),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: primaryColor, width: 2),
        ),
        hintStyle: const TextStyle(color: textMuted),
      ),

      // ----------------------------------------------------------------------
      // BUTTONS
      // ----------------------------------------------------------------------
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          elevation: 0,
          backgroundColor: primaryColor,
          foregroundColor: AppColors.white,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(10),
          ),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        ),
      ),

      // ----------------------------------------------------------------------
      // DIVIDERS
      // ----------------------------------------------------------------------
      dividerTheme: const DividerThemeData(color: borderColor, thickness: 1),
    );
  }
}
