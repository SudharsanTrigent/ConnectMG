import 'package:flutter/material.dart';

import 'app_breakpoints.dart';

class AppTextStyles {
  AppTextStyles._();

  // Base sizes
  static const double _h1 = 30;
  static const double _h2 = 25;
  static const double _h3 = 20;
  static const double _bodyLg = 16;
  static const double _bodyMd = 14;
  static const double _bodySm = 12;

  static double _scale(BuildContext context) {
    return AppBreakpoints.scaleForWidth(MediaQuery.of(context).size.width);
  }

  static TextStyle _base(BuildContext context) =>
      TextStyle(color: Colors.black87, height: 1.3);

  // --------------------------------------------------------------------------
  // HEADINGS
  // --------------------------------------------------------------------------

  static TextStyle h1(BuildContext context) => _base(context).copyWith(
    fontSize: _h1 * _scale(context),
    fontWeight: FontWeight.bold,
    letterSpacing: -0.5,
    height: 1.2,
  );

  static TextStyle h2(BuildContext context) => _base(context).copyWith(
    fontSize: _h2 * _scale(context),
    fontWeight: FontWeight.bold,
    letterSpacing: -0.3,
  );

  static TextStyle h3(BuildContext context) => _base(
    context,
  ).copyWith(fontSize: _h3 * _scale(context), fontWeight: FontWeight.w600);

  // --------------------------------------------------------------------------
  // BODY
  // --------------------------------------------------------------------------

  static TextStyle bodyLarge(BuildContext context) =>
      _base(context).copyWith(fontSize: _bodyLg * _scale(context));

  static TextStyle bodyMedium(BuildContext context) =>
      _base(context).copyWith(fontSize: _bodyMd * _scale(context));

  static TextStyle bodySmall(BuildContext context) => _base(
    context,
  ).copyWith(fontSize: _bodySm * _scale(context), color: Colors.black54);

  // --------------------------------------------------------------------------
  // BUTTON / CAPTION
  // --------------------------------------------------------------------------

  static TextStyle button(BuildContext context) => _base(context).copyWith(
    fontSize: _bodyLg * _scale(context),
    fontWeight: FontWeight.w600,
    height: 1,
  );

  static TextStyle caption(BuildContext context) => _base(
    context,
  ).copyWith(fontSize: _bodySm * _scale(context), color: Colors.black54);
}
