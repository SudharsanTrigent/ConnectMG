import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';

/// Modal dialog widget for editing agent details
/// Positioned to the left of the edit button with an arrow pointing to it
class AgentEditModalWidget {
  /// Show agent edit modal dialog
  /// 
  /// [context] - BuildContext to show the dialog
  /// [editButtonKey] - GlobalKey of the edit button to position modal relative to it
  /// [initialEmail] - Initial email value
  /// [initialPhone] - Initial phone value
  /// [initialAvgNB] - Initial Avg.NB/MO value
  /// [initialHours] - Initial hours data
  /// [onUpdate] - Callback when Update button is pressed with updated values
  static Future<void> show({
    required BuildContext context,
    GlobalKey? editButtonKey,
    String initialEmail = 'dashadmin@mail.com',
    String initialPhone = '567-785-390',
    String initialAvgNB = '122',
    Map<String, Map<String, String>>? initialHours,
    Function(String? email, String? phone, String? premVolume, Map<String, Map<String, String>>? hours)? onUpdate,
  }) async {
    final screenSize = MediaQuery.of(context).size;
    
    // Fixed dimensions - rectangular modal (wider than tall)
    final modalWidth = 700.0;
    final modalHeight = 350.0;
    
    // Calculate position based on edit button (position to the left)
    double leftPosition = screenSize.width * 0.1; // Fallback
    double topPosition = screenSize.height * 0.2; // Fallback
    
    // Add margin from top to avoid navbar overlap
    const topMargin = 80.0;
    
    if (editButtonKey?.currentContext != null) {
      final RenderBox? renderBox = editButtonKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final buttonPosition = renderBox.localToGlobal(Offset.zero);
        final buttonSize = renderBox.size;
        
        const spacing = 8.0;
        // Position modal to the left of the button
        leftPosition = buttonPosition.dx - modalWidth - spacing;
        
        // Center vertically with the button, but ensure minimum top margin
        topPosition = buttonPosition.dy + (buttonSize.height / 2) - (modalHeight / 2);
        
        // Ensure minimum margin from top (to avoid navbar overlap)
        if (topPosition < topMargin) {
          topPosition = topMargin;
        }
        
        // Ensure popover doesn't go off screen
        if (leftPosition < 0) {
          leftPosition = 16;
        }
        if (topPosition + modalHeight > screenSize.height) {
          topPosition = screenSize.height - modalHeight - 16;
        }
      }
    } else {
      // Apply top margin even for fallback position
      topPosition = topMargin;
    }

    return showDialog(
      context: context,
      barrierDismissible: true,
      barrierColor: Colors.black.withValues(alpha: 0),
      builder: (BuildContext context) {
        return _AgentEditModalContent(
          modalWidth: modalWidth,
          modalHeight: modalHeight,
          leftPosition: leftPosition,
          topPosition: topPosition,
          editButtonKey: editButtonKey,
          initialEmail: initialEmail,
          initialPhone: initialPhone,
          initialAvgNB: initialAvgNB,
          initialHours: initialHours ?? {
            'Mon-Fri': {'open': '08:30 AM', 'close': '10:45 PM'},
            'Sat': {'open': 'Open', 'close': 'Close'},
            'Sun': {'open': '09:00 AM', 'close': '04:00 PM'},
          },
          onUpdate: onUpdate,
        );
      },
    );
  }
}

/// Internal widget that handles the edit form
class _AgentEditModalContent extends StatefulWidget {
  final double modalWidth;
  final double modalHeight;
  final double leftPosition;
  final double topPosition;
  final GlobalKey? editButtonKey;
  final String initialEmail;
  final String initialPhone;
  final String initialAvgNB;
  final Map<String, Map<String, String>> initialHours;
  final Function(String? email, String? phone, String? premVolume, Map<String, Map<String, String>>? hours)? onUpdate;

  const _AgentEditModalContent({
    required this.modalWidth,
    required this.modalHeight,
    required this.leftPosition,
    required this.topPosition,
    this.editButtonKey,
    required this.initialEmail,
    required this.initialPhone,
    required this.initialAvgNB,
    required this.initialHours,
    this.onUpdate,
  });

  @override
  State<_AgentEditModalContent> createState() => _AgentEditModalContentState();
}

class _AgentEditModalContentState extends State<_AgentEditModalContent> {
  late TextEditingController _emailController;
  late TextEditingController _phoneController;
  late TextEditingController _avgNBController;
  
  // Hours data structure: { 'Mon-Fri': {'open': '08:30 AM', 'close': '10:45 PM'}, ... }
  late Map<String, Map<String, String>> _hours;
  
  // Checkbox state for each day (true if hours are enabled/set)
  late Map<String, bool> _hoursEnabled;
  
  // Time picker state
  String? _selectedDay;
  String? _selectedTimeType; // 'open' or 'close'
  bool _showTimePicker = false;
  int _selectedHour = 8;
  int _selectedMinute = 0;
  String _selectedAmPm = 'AM';
  
  // CupertinoPicker controllers
  late FixedExtentScrollController _hourController;
  late FixedExtentScrollController _minuteController;
  late FixedExtentScrollController _amPmController;

  /// Clean Avg.NB/MO value: strip leading zeros and treat all zeros as empty
  String _cleanAvgNBValue(String value) {
    if (value.isEmpty) return '';
    
    // Remove all leading zeros
    String cleaned = value.replaceFirst(RegExp(r'^0+'), '');
    
    // If result is empty (all zeros), return empty string
    if (cleaned.isEmpty) return '';
    
    return cleaned;
  }

  @override
  void initState() {
    super.initState();
    _emailController = TextEditingController(text: widget.initialEmail);
    _phoneController = TextEditingController(text: widget.initialPhone);
    _avgNBController = TextEditingController(text: _cleanAvgNBValue(widget.initialAvgNB));
    _hours = Map<String, Map<String, String>>.from(
      widget.initialHours.map((key, value) => MapEntry(key, Map<String, String>.from(value)))
    );
    
    // Initialize checkbox state based on whether hours exist
    _hoursEnabled = {
      'Mon-Fri': (_hours['Mon-Fri']?['open']?.isNotEmpty ?? false) || 
                 (_hours['Mon-Fri']?['close']?.isNotEmpty ?? false),
      'Sat': (_hours['Sat']?['open']?.isNotEmpty ?? false) || 
             (_hours['Sat']?['close']?.isNotEmpty ?? false),
      'Sun': (_hours['Sun']?['open']?.isNotEmpty ?? false) || 
             (_hours['Sun']?['close']?.isNotEmpty ?? false),
    };
    
    // Initialize CupertinoPicker controllers
    _hourController = FixedExtentScrollController();
    _minuteController = FixedExtentScrollController();
    _amPmController = FixedExtentScrollController();
  }

  @override
  void dispose() {
    _emailController.dispose();
    _phoneController.dispose();
    _avgNBController.dispose();
    _hourController.dispose();
    _minuteController.dispose();
    _amPmController.dispose();
    super.dispose();
  }

  void _openTimePicker(String day, String timeType) {
    setState(() {
      _selectedDay = day;
      _selectedTimeType = timeType;
      _showTimePicker = true;
      
      // Parse current time if exists
      final currentTime = _hours[day]?[timeType] ?? '';
      if (currentTime.isNotEmpty && currentTime != 'Open' && currentTime != 'Close') {
        final parts = currentTime.split(' ');
        if (parts.length == 2) {
          _selectedAmPm = parts[1];
          final timeParts = parts[0].split(':');
          if (timeParts.length == 2) {
            int hour = int.tryParse(timeParts[0]) ?? 8;
            int minute = int.tryParse(timeParts[1]) ?? 0;
            
            // Convert to 24-hour format for internal use
            if (_selectedAmPm == 'PM' && hour != 12) {
              hour += 12;
            } else if (_selectedAmPm == 'AM' && hour == 12) {
              hour = 0;
            }
            
            _selectedHour = hour;
            _selectedMinute = minute;
          }
        }
      }
      
      // Set scroll positions for CupertinoPicker
      // Convert to 12-hour for display
      int displayHour = _selectedHour;
      if (displayHour > 12) {
        displayHour -= 12;
      } else if (displayHour == 0) {
        displayHour = 12;
      }
      
      // Scroll to selected positions
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _hourController.animateToItem(
          displayHour - 1, // 0-indexed
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOut,
        );
        _minuteController.animateToItem(
          _selectedMinute,
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOut,
        );
        _amPmController.animateToItem(
          _selectedAmPm == 'AM' ? 0 : 1,
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOut,
        );
      });
    });
  }

  void _applyTime() {
    if (_selectedDay != null && _selectedTimeType != null) {
      // Convert to 12-hour format
      int displayHour = _selectedHour;
      if (displayHour > 12) {
        displayHour -= 12;
      } else if (displayHour == 0) {
        displayHour = 12;
      }
      
      final amPm = _selectedHour >= 12 ? 'PM' : 'AM';
      final minuteStr = _selectedMinute.toString().padLeft(2, '0');
      final timeStr = '$displayHour:$minuteStr $amPm';
      
      setState(() {
        if (_hours[_selectedDay!] == null) {
          _hours[_selectedDay!] = {};
        }
        _hours[_selectedDay!]![_selectedTimeType!] = timeStr;
        // Ensure checkbox is enabled when time is set
        _hoursEnabled[_selectedDay!] = true;
        _showTimePicker = false;
      });
    }
  }

  void _cancelTimePicker() {
    setState(() {
      _showTimePicker = false;
      _selectedDay = null;
      _selectedTimeType = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    // Calculate arrow position relative to edit button
    double arrowTop = widget.topPosition + (widget.modalHeight / 2);
    double arrowLeft = widget.leftPosition + widget.modalWidth;
    
    if (widget.editButtonKey?.currentContext != null) {
      final RenderBox? renderBox = widget.editButtonKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final buttonPosition = renderBox.localToGlobal(Offset.zero);
        final buttonSize = renderBox.size;
        // Arrow should point to the center of the edit button
        arrowTop = buttonPosition.dy + (buttonSize.height / 2);
      }
    }
    
    return GestureDetector(
      onTap: () {
        if (!_showTimePicker) {
          Navigator.of(context).pop();
        }
      },
      behavior: HitTestBehavior.opaque,
      child: Material(
        color: Colors.transparent,
        child: Stack(
          children: [
            // Arrow pointing to edit button (right-pointing arrow)
            if (widget.editButtonKey != null)
              Positioned(
                left: arrowLeft - 8,
                top: arrowTop - 8,
                child: CustomPaint(
                  size: const Size(16, 16),
                  painter: _RightArrowPainter(),
                ),
              ),
            // Positioned modal
            Positioned(
              left: widget.leftPosition,
              top: widget.topPosition,
              child: GestureDetector(
                onTap: () {}, // Prevent tap from propagating to parent
                child: Container(
                  height: widget.modalHeight,
                  width: widget.modalWidth,
                  decoration: BoxDecoration(
                    color: AppColors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: AppColors.border,
                      width: 1.0,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.2),
                        blurRadius: 20,
                        offset: const Offset(0, 10),
                      ),
                    ],
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Stack(
                      children: [
                        // Form content with padding for footer
                        SingleChildScrollView(
                          padding: EdgeInsets.only(
                            left: AppDimensions.spaceMd(context),
                            right: AppDimensions.spaceMd(context),
                            top: AppDimensions.spaceMd(context),
                            bottom: 80, // Space for footer
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Two column layout
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  // Left column: Email and Avg.NB/MO (smaller width)
                                  Expanded(
                                    flex: 1,
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        // Email field
                                        _buildTextField(
                                          context,
                                          icon: Icons.email_outlined,
                                          label: 'Email',
                                          controller: _emailController,
                                        ),
                                        SizedBox(height: AppDimensions.spaceMd(context)),
                                        // Avg.NB/MO field
                                        _buildTextField(
                                          context,
                                          icon: Icons.bar_chart_outlined,
                                          label: 'Avg.NB/MO',
                                          controller: _avgNBController,
                                        ),
                                      ],
                                    ),
                                  ),
                                  SizedBox(width: AppDimensions.spaceMd(context)),
                                  // Right column: Phone No and Hours (larger width)
                                  Expanded(
                                    flex: 2,
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        // Phone No field
                                        _buildTextField(
                                          context,
                                          icon: Icons.phone_outlined,
                                          label: 'Phone No',
                                          controller: _phoneController,
                                        ),
                                        SizedBox(height: AppDimensions.spaceMd(context)),
                                        // Hours section
                                        Text(
                                          'Hours',
                                          style: TextStyle(
                                            fontSize: AppDimensions.fontSize14(context),
                                            fontWeight: FontWeight.w600,
                                            color: AppColors.textBlack87,
                                          ),
                                        ),
                                        SizedBox(height: AppDimensions.spaceSm(context)),
                                        // Column headers for Open and Close
                                        Padding(
                                          padding: EdgeInsets.only(
                                            left: 50.0 + AppDimensions.spaceXs(context) + 50.0 + AppDimensions.spaceSm(context),
                                          ),
                                          child: Row(
                                            children: [
                                              Expanded(
                                                child: Text(
                                                  'Open',
                                                  style: TextStyle(
                                                    fontSize: AppDimensions.fontSize12(context),
                                                    fontWeight: FontWeight.w500,
                                                    color: AppColors.textSecondary,
                                                  ),
                                                ),
                                              ),
                                              SizedBox(width: AppDimensions.spaceSm(context)),
                                              SizedBox(width: 20), // Space for dash
                                              SizedBox(width: AppDimensions.spaceSm(context)),
                                              Expanded(
                                                child: Text(
                                                  'Close',
                                                  style: TextStyle(
                                                    fontSize: AppDimensions.fontSize12(context),
                                                    fontWeight: FontWeight.w500,
                                                    color: AppColors.textSecondary,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                        SizedBox(height: AppDimensions.spaceXs(context)),
                                        // Mon-Fri hours
                                        _buildHoursRow(context, 'Mon-Fri'),
                                        SizedBox(height: AppDimensions.spaceSm(context)),
                                        // Sat hours
                                        _buildHoursRow(context, 'Sat'),
                                        SizedBox(height: AppDimensions.spaceSm(context)),
                                        // Sun hours
                                        _buildHoursRow(context, 'Sun'),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        // Footer buttons (positioned at bottom)
                        Positioned(
                          left: 0,
                          right: 0,
                          bottom: 0,
                          child: Container(
                            padding: AppDimensions.padding16(context),
                            decoration: BoxDecoration(
                              color: AppColors.white,
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                // Cancel button
                                ElevatedButton(
                                  onPressed: () => Navigator.of(context).pop(),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.transparent,
                                    surfaceTintColor: AppColors.textMuted,
                                    shadowColor: Colors.transparent,
                                    padding: EdgeInsets.symmetric(
                                      horizontal: AppDimensions.spaceMd(context),
                                      vertical: AppDimensions.spaceSm(context),
                                  ),
                                  ),
                                  child: Text(
                                    'Cancel',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                ),
                                SizedBox(width: AppDimensions.spaceSm(context)),
                                // Update button
                                ElevatedButton(
                                  onPressed: () {
                                    // Call onUpdate callback with current values
                                    if (widget.onUpdate != null) {
                                      // Clean the Avg.NB/MO value: strip leading zeros
                                      // If empty after cleaning, send "0" to API (user removed all values)
                                      final avgNBValue = _avgNBController.text.trim();
                                      final cleanedValue = _cleanAvgNBValue(avgNBValue);
                                      final cleanedAvgNB = cleanedValue.isEmpty ? "0" : cleanedValue;
                                      
                                      widget.onUpdate!(
                                        _emailController.text.trim(),
                                        _phoneController.text.trim(),
                                        cleanedAvgNB,
                                        _hours,
                                      );
                                    }
                                    Navigator.of(context).pop();
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.primaryBlue,
                                    foregroundColor: AppColors.white,
                                    padding: EdgeInsets.symmetric(
                                      horizontal: AppDimensions.spaceMd(context),
                                      vertical: AppDimensions.spaceSm(context),
                                    ),
                                  ),
                                  child: Text(
                                    'Update',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        // Time picker overlay (positioned absolutely with backdrop)
                        if (_showTimePicker)
                          Positioned.fill(
                            child: GestureDetector(
                              onTap: _cancelTimePicker,
                              child: Container(
                                color: Colors.black.withValues(alpha: 0.3),
                                child: Center(
                                  child: GestureDetector(
                                    onTap: () {}, // Prevent tap from closing overlay
                                    child: _buildTimePicker(context),
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTextField(
    BuildContext context, {
    required IconData icon,
    required String label,
    required TextEditingController controller,
  }) {
    return Row(
      children: [
        Icon(
          icon,
          size: AppDimensions.iconSize18(context),
          color: AppColors.textSecondary,
        ),
        SizedBox(width: AppDimensions.spaceSm(context)),
        Expanded(
          child: TextField(
            controller: controller,
            decoration: InputDecoration(
              labelText: label,
              labelStyle: TextStyle(
                fontSize: AppDimensions.fontSize14(context),
                color: AppColors.textSecondary,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: AppColors.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: AppColors.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: AppColors.primaryBlue, width: 2),
              ),
              contentPadding: EdgeInsets.symmetric(
                horizontal: AppDimensions.spaceSm(context),
                vertical: AppDimensions.spaceSm(context),
              ),
            ),
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              color: AppColors.textBlack87,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildHoursRow(BuildContext context, String day) {
    final dayHours = _hours[day] ?? {'open': '', 'close': ''};
    final openTime = dayHours['open'] ?? '';
    final closeTime = dayHours['close'] ?? '';
    final isEnabled = _hoursEnabled[day] ?? false;

    return Row(
      children: [
        // Checkbox
        Checkbox(
          value: isEnabled,
          onChanged: (value) {
            setState(() {
              _hoursEnabled[day] = value ?? false;
              if (!_hoursEnabled[day]!) {
                // Clear times when checkbox is unchecked
                if (_hours[day] == null) {
                  _hours[day] = {};
                }
                _hours[day]!['open'] = '';
                _hours[day]!['close'] = '';
              }
            });
          },
          activeColor: AppColors.primaryBlue,
          materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
          visualDensity: VisualDensity.compact,
        ),
        SizedBox(width: AppDimensions.spaceXs(context)),
        // Day label with icon
        Row(
          children: [
            Icon(
              Icons.access_time,
              size: AppDimensions.iconSize16(context),
              color: AppColors.textSecondary,
            ),
            SizedBox(width: AppDimensions.spaceXs(context)),
            SizedBox(
              width: 60,
              child: Text(
                day,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.textBlack87,
                ),
              ),
            ),
          ],
        ),
        SizedBox(width: AppDimensions.spaceSm(context)),
        // Open time
        Expanded(
          child: GestureDetector(
            onTap: isEnabled ? () => _openTimePicker(day, 'open') : null,
            child: Opacity(
              opacity: isEnabled ? 1.0 : 0.6,
              child: Container(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceSm(context),
                  vertical: AppDimensions.spaceXs(context),
                ),
                decoration: BoxDecoration(
                  border: Border.all(
                    color: isEnabled ? AppColors.border : AppColors.border.withValues(alpha: 0.5),
                  ),
                  borderRadius: BorderRadius.circular(8),
                  color: isEnabled ? AppColors.white : AppColors.white.withValues(alpha: 0.5),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.access_time,
                      size: AppDimensions.iconSize16(context),
                      color: AppColors.textSecondary,
                    ),
                    SizedBox(width: AppDimensions.spaceXs(context)),
                    Text(
                      isEnabled && openTime.isNotEmpty ? openTime : 'Open',
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize14(context),
                        color: isEnabled ? AppColors.textBlack87 : AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        SizedBox(width: AppDimensions.spaceSm(context)),
        Text(
          '-',
          style: TextStyle(
            fontSize: AppDimensions.fontSize14(context),
            color: AppColors.textSecondary,
          ),
        ),
        SizedBox(width: AppDimensions.spaceSm(context)),
        // Close time
        Expanded(
          child: GestureDetector(
            onTap: isEnabled ? () => _openTimePicker(day, 'close') : null,
            child: Opacity(
              opacity: isEnabled ? 1.0 : 0.6,
              child: Container(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceSm(context),
                  vertical: AppDimensions.spaceXs(context),
                ),
                decoration: BoxDecoration(
                  border: Border.all(
                    color: isEnabled ? AppColors.border : AppColors.border.withValues(alpha: 0.5),
                  ),
                  borderRadius: BorderRadius.circular(8),
                  color: isEnabled ? AppColors.white : AppColors.white.withValues(alpha: 0.5),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.access_time,
                      size: AppDimensions.iconSize16(context),
                      color: AppColors.textSecondary,
                    ),
                    SizedBox(width: AppDimensions.spaceXs(context)),
                    Text(
                      isEnabled && closeTime.isNotEmpty ? closeTime : 'Close',
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize14(context),
                        color: isEnabled ? AppColors.textBlack87 : AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildTimePicker(BuildContext context) {
    return GestureDetector(
      onTap: () {}, // Prevent tap from closing overlay
      child: Container(
        width: 320,
        padding: AppDimensions.padding16(context),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(8),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.15),
              blurRadius: 15,
              offset: const Offset(0, 5),
              spreadRadius: 0,
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // CupertinoPicker for time selection
            SizedBox(
              height: 216, // Standard CupertinoPicker height
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Hours column
                  Expanded(
                    child: Column(
                      children: [
                        Padding(
                          padding: EdgeInsets.only(bottom: AppDimensions.spaceXs(context)),
                          child: Text(
                            'Hours',
                            style: TextStyle(
                              fontSize: AppDimensions.fontSize12(context),
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ),
                        Expanded(
                          child: CupertinoPicker(
                            scrollController: _hourController,
                            itemExtent: 32.0,
                            onSelectedItemChanged: (int index) {
                              setState(() {
                                int hour = index + 1; // 1-12
                                // Convert to 24-hour format
                                if (_selectedAmPm == 'PM' && hour != 12) {
                                  _selectedHour = hour + 12;
                                } else if (_selectedAmPm == 'AM' && hour == 12) {
                                  _selectedHour = 0;
                                } else {
                                  _selectedHour = hour;
                                }
                              });
                            },
                            children: List<Widget>.generate(12, (int index) {
                              return Center(
                                child: Text(
                                  '${index + 1}',
                                  style: TextStyle(
                                    fontSize: AppDimensions.fontSize16(context),
                                    color: AppColors.textBlack87,
                                  ),
                                ),
                              );
                            }),
                          ),
                        ),
                      ],
                    ),
                  ),
                  // Minutes column
                  Expanded(
                    child: Column(
                      children: [
                        Padding(
                          padding: EdgeInsets.only(bottom: AppDimensions.spaceXs(context)),
                          child: Text(
                            'Minutes',
                            style: TextStyle(
                              fontSize: AppDimensions.fontSize12(context),
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ),
                        Expanded(
                          child: CupertinoPicker(
                            scrollController: _minuteController,
                            itemExtent: 32.0,
                            onSelectedItemChanged: (int index) {
                              setState(() {
                                _selectedMinute = index;
                              });
                            },
                            children: List<Widget>.generate(60, (int index) {
                              return Center(
                                child: Text(
                                  index.toString().padLeft(2, '0'),
                                  style: TextStyle(
                                    fontSize: AppDimensions.fontSize16(context),
                                    color: AppColors.textBlack87,
                                  ),
                                ),
                              );
                            }),
                          ),
                        ),
                      ],
                    ),
                  ),
                  // AM/PM column
                  Expanded(
                    child: Column(
                      children: [
                        Padding(
                          padding: EdgeInsets.only(bottom: AppDimensions.spaceXs(context)),
                          child: Text(
                            '',
                            style: TextStyle(
                              fontSize: AppDimensions.fontSize12(context),
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ),
                        Expanded(
                          child: CupertinoPicker(
                            scrollController: _amPmController,
                            itemExtent: 32.0,
                            onSelectedItemChanged: (int index) {
                              setState(() {
                                _selectedAmPm = index == 0 ? 'AM' : 'PM';
                                // Update hour when AM/PM changes
                                if (_selectedAmPm == 'PM' && _selectedHour < 12) {
                                  _selectedHour += 12;
                                } else if (_selectedAmPm == 'AM' && _selectedHour >= 12) {
                                  _selectedHour -= 12;
                                }
                              });
                            },
                            children: const [
                              Center(child: Text('AM')),
                              Center(child: Text('PM')),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: AppDimensions.spaceMd(context)),
            // Action buttons
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: _cancelTimePicker,
                  child: Text(
                    'Cancel',
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize14(context),
                      color: AppColors.textSecondary,
                    ),
                  ),
                ),
                SizedBox(width: AppDimensions.spaceSm(context)),
                ElevatedButton(
                  onPressed: _applyTime,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryBlue,
                    foregroundColor: AppColors.white,
                  ),
                  child: Text(
                    'OK',
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize14(context),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

}

/// Custom painter for drawing the right-pointing arrow
class _RightArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;

    final path = Path();
    // Draw a right-pointing triangle (arrow pointing left to right)
    path.moveTo(size.width, size.height / 2); // Right point
    path.lineTo(0, 0); // Top left
    path.lineTo(0, size.height); // Bottom left
    path.close();

    canvas.drawPath(path, paint);
    
    // Add shadow for depth
    final shadowPaint = Paint()
      ..color = Colors.black.withValues(alpha: 0.2)
      ..style = PaintingStyle.fill;
    
    final shadowPath = Path();
    shadowPath.moveTo(size.width, size.height / 2);
    shadowPath.lineTo(0, 0);
    shadowPath.lineTo(0, size.height);
    shadowPath.close();
    
    canvas.save();
    canvas.translate(1, 1);
    canvas.drawPath(shadowPath, shadowPaint);
    canvas.restore();
    
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
