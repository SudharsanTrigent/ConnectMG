import 'package:flutter/material.dart';

/// App-wide color constants
class AppColors {
  AppColors._();

  // Primary colors
  static const Color primary = Color(0xFF0D47A1);
  static const Color primaryDark = Color(0xFF0D47A1);
  static const Color primaryLight = Color(0xFF64B5F6);
  static const Color primaryBlue = Color(0xFF006AAA);
  static const Color primaryBlueDark = Color(0xFF00609C);

  // Accent colors
  static const Color accent = Color(0xFF03A9F4);
  static const Color iconBlue = Color(0xFF5DADE2);
  static const Color accentIconBlue = Color(0xFF00609a);
  static const Color valueBlue = Color(0xFF3B82F6);

  // Background colors
  static const Color background = Color(0xFFF2F4F7);
  static const Color backgroundLight = Color(0xFFF2F4F7);
  static const Color iconBackground = Color(0xFFE8F0F4);
  static const Color datePillBackground = Color(0xFFDDDDDD);
  static const Color filterPanelBackground = Color(0xFFDDDDDD);
  static const Color dropdownIconColor = Color(0xFF555555);
  static const Color callPlanLegendsContainer = Color(0xFFF0F0F0);
  static const Color filterDivider = Color(0xFFDDDDDD);
  static const Color cpbuildTextfieldBackground = Color(0xFFE0E7EF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color prospectsTableHeader = Color(0xFFE1F2FF);
  static const Color deleteAllButton = Color(0xFF9F2242);

  // Gradient colors
  static const Color gradientBlueStart = Color(0xFF4680A3);
  static const Color gradientBlueEnd = Color(0xFF3B6F8F);

  // // Gradient colors
  // static const Color gradientBlueStart = Color(0xFF4680A3);
  // static const Color gradientBlueEnd = Color(0xFF3B6F8F);

  // Text colors
  static const Color textPrimary = Color(0xFF1C1E21);
  static const Color textPrimaryDark = Color(0xFF212121);
  static const Color textSecondary = Color(0xFF757575);
  static const Color textMuted = Color(0xFF6B7280);
  static const Color textTertiary = Color(0xFF999999);
  static const Color textHint = Color(0xFF9E9E9E);
  static const Color textBlack87 = Colors.black87;

  // Status colors
  static const Color success = Color(0xFF4CAF50);
  static const Color error = Color(0xFFF44336);
  static const Color warning = Color(0xFFFF9800);
  static const Color info = Color(0xFF2196F3);

  // Border colors
  static const Color border = Color(0xFFE5E7EB);
  static const Color borderLight = Color(0xFFE5E7EB);
  static const Color divider = Color(0xFFBDBDBD);

  // Standard Material colors (for convenience)
  static const Color white = Colors.white;
  static const Color black = Colors.black;
  static const Color green = Colors.green;
  static const Color blue = Colors.blue;
  static const Color yellow = Colors.yellow;
  static const Color red = Colors.red;
  static const Color grey = Colors.grey;
  static const Color transparent = Colors.transparent;
  
  // Grey shades (commonly used)
  static Color get grey200 => Colors.grey[200]!;
  static Color get grey600 => Colors.grey[600]!;
  static Color get grey700 => Colors.grey[700]!;
  
  // Status indicator colors (for agent status)
  static Color get statusGreen => Colors.green;
  static Color get statusBlue => Colors.blue;
  static Color get statusYellow => Colors.yellow;

  // Agent List Card colors
  static const Color agentCardHeaderBackground = Color(0xFF4680A3);
  static const Color agentCardHeaderText = Color(0xFFFFFFFF);
  static const Color agentCardHeaderIcon = Color(0xFFFFFFFF);
  static const Color agentCardNameText = Color(0xFF212121); 
  static const Color agentCardLocationText = Color(0xFF757575);
  static const Color agentCardIdText = Color(0xFF757575);
  static const Color agentCardDivider = Color(0xFFE0E0E0); 

  // Agent Status colors
  static const Color agentStatusActive = Color(0xFF2196F3);
  static const Color agentStatusSuspended = Color(0xFFFF9800); 
  static const Color agentStatusCancelled = Color(0xFFF44336);

  // Error Handlers / Response handlers
  static const Color errorRed = Color(0xFFF44336);
  
}
