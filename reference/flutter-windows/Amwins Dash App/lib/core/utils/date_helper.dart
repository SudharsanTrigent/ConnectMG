/// Helper class for date calculations
class DateHelper {
  /// Get the start of the current week (Sunday)
  /// Week starts on Sunday and ends on Saturday
  static DateTime getStartOfWeek() {
    final now = DateTime.now();
    final currentWeekday = now.weekday;
    
    // In Dart, weekday is 1-7 (Monday-Sunday)
    // We need Sunday as day 1, so adjust
    final daysToSubtract = currentWeekday == 7 ? 0 : currentWeekday;
    
    final startOfWeek = now.subtract(Duration(days: daysToSubtract));
    return DateTime(startOfWeek.year, startOfWeek.month, startOfWeek.day);
  }

  /// Get the end of the current week (Saturday)
  /// Week starts on Sunday and ends on Saturday
  static DateTime getEndOfWeek() {
    final startOfWeek = getStartOfWeek();
    final endOfWeek = startOfWeek.add(const Duration(days: 6));
    return DateTime(endOfWeek.year, endOfWeek.month, endOfWeek.day);
  }

  /// Get the start of the current month
  static DateTime getStartOfMonth() {
    final now = DateTime.now();
    return DateTime(now.year, now.month, 1);
  }

  /// Get the end of the current month (last day of month)
  static DateTime getEndOfMonth() {
    final now = DateTime.now();
    // Get the first day of next month, then subtract 1 day
    final nextMonth = DateTime(now.year, now.month + 1, 1);
    final endOfMonth = nextMonth.subtract(const Duration(days: 1));
    return DateTime(endOfMonth.year, endOfMonth.month, endOfMonth.day);
  }

  /// Get today's date at midnight
  static DateTime getToday() {
    final now = DateTime.now();
    return DateTime(now.year, now.month, now.day);
  }

  /// Format date to YYYYMMDD format for API
  static String formatDateForApi(DateTime date) {
    final year = date.year.toString();
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');
    return '$year$month$day';
  }

  /// Get formatted start of week
  static String getStartOfWeekFormatted() {
    return formatDateForApi(getStartOfWeek());
  }

  /// Get formatted end of week
  static String getEndOfWeekFormatted() {
    return formatDateForApi(getEndOfWeek());
  }

  /// Get formatted start of month
  static String getStartOfMonthFormatted() {
    return formatDateForApi(getStartOfMonth());
  }

  /// Get formatted end of month
  static String getEndOfMonthFormatted() {
    return formatDateForApi(getEndOfMonth());
  }

  /// Get formatted today's date
  static String getTodayFormatted() {
    return formatDateForApi(getToday());
  }

  /// Get Monday of the current week
  /// Week starts on Monday and ends on Friday (for call plan)
  static DateTime getMondayOfWeek() {
    final now = DateTime.now();
    final currentWeekday = now.weekday; // 1 = Monday, 7 = Sunday
    
    // Calculate days to subtract to get to Monday
    // If today is Monday (1), subtract 0 days
    // If today is Tuesday (2), subtract 1 day
    // If today is Sunday (7), subtract 6 days
    final daysToSubtract = currentWeekday == 1 ? 0 : currentWeekday - 1;
    
    final monday = now.subtract(Duration(days: daysToSubtract));
    return DateTime(monday.year, monday.month, monday.day);
  }

  /// Get Friday of the current week
  /// Week starts on Monday and ends on Friday (for call plan)
  static DateTime getFridayOfWeek() {
    final monday = getMondayOfWeek();
    final friday = monday.add(const Duration(days: 4)); // Monday + 4 days = Friday
    return DateTime(friday.year, friday.month, friday.day);
  }

  /// Get formatted Monday of current week (YYYYMMDD)
  static String getMondayOfWeekFormatted() {
    return formatDateForApi(getMondayOfWeek());
  }

  /// Get formatted Friday of current week (YYYYMMDD)
  static String getFridayOfWeekFormatted() {
    return formatDateForApi(getFridayOfWeek());
  }

  /// Get the previous month's date in YYYYMM format
  /// If today is 202601 (January 2026), returns 202512 (December 2025)
  /// If today is 202602 (February 2026), returns 202601 (January 2026)
  String getPreviousMonthDate() {
    final now = DateTime.now();
    // Subtract one month
    final previousMonth = DateTime(now.year, now.month - 1, 1);
    // Format as YYYYMM
    final year = previousMonth.year;
    final month = previousMonth.month.toString().padLeft(2, '0');
    return '$year$month';
  }

  /// Format date from YYYYMM format to "YYYY MonthName" format
  /// Example: "202512" -> "2025 Dec", "202601" -> "2026 Jan"
  String formatDateForDisplay(String yyyymmDate) {
    if (yyyymmDate.length != 6) {
      return yyyymmDate; // Return as-is if format is invalid
    }
    
    try {
      final year = yyyymmDate.substring(0, 4);
      final monthStr = yyyymmDate.substring(4, 6);
      final month = int.parse(monthStr);
      
      if (month < 1 || month > 12) {
        return yyyymmDate; // Return as-is if month is invalid
      }
      
      // Month names
      const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];
      
      return '$year ${monthNames[month - 1]}';
    } catch (e) {
      return yyyymmDate; // Return as-is if parsing fails
    }
  }
}