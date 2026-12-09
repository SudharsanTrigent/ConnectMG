class AppBreakpoints {
  AppBreakpoints._();

  static const double small = 900;
  static const double medium = 1200;
  static const double large = 1600;

  static double scaleForWidth(double width) {
    if (width >= large) return 1.15;
    if (width >= medium) return 1.0;
    if (width >= small) return 0.9;
    return 0.85;
  }
}
