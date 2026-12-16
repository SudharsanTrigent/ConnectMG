import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Agent Information Card Widget
/// Displays comprehensive agent details including name, status, contact info, and action buttons
class AgentInfoCard extends StatefulWidget {
  final String agentName;
  final String agentInitial;
  final String status; // 'Active', 'Suspended', 'Cancelled'
  final String email;
  final bool isEmailValid;
  final String phone;
  final String beneficiaryInfo;
  final String hours;
  final bool isStoreHoursValid;
  final String lastVisit;
  final String? lastVisitColor; // 'white', 'green', or 'red'
  final String avgNewBusinessPerMonth;
  final bool isPremVolValid;
  final String contractStatus;
  final bool isContractStatusValid;
  final bool isCheckedIn; // Toggle state: true = Check Out, false = Check In
  final Future<void> Function(bool)? onCheckInToggle; // Callback when toggle changes (async)
  final VoidCallback? onRefresh;
  final VoidCallback? onStatistics;
  final VoidCallback? onEdit;
  final GlobalKey? editButtonKey;

  const AgentInfoCard({
    super.key,
    required this.agentName,
    required this.agentInitial,
    this.status = 'Active',
    required this.email,
    this.isEmailValid = true,
    required this.phone,
    required this.beneficiaryInfo,
    required this.hours,
    this.isStoreHoursValid = true,
    required this.lastVisit,
    this.lastVisitColor,
    required this.avgNewBusinessPerMonth,
    this.isPremVolValid = true,
    required this.contractStatus,
    this.isContractStatusValid = true,
    this.isCheckedIn = false, // Default to "Check In" (OFF)
    this.onCheckInToggle,
    this.onRefresh,
    this.onStatistics,
    this.onEdit,
    this.editButtonKey,
  });

  @override
  State<AgentInfoCard> createState() => _AgentInfoCardState();
}

class _AgentInfoCardState extends State<AgentInfoCard> {
  late bool _isCheckedIn;

  @override
  void initState() {
    super.initState();
    _isCheckedIn = widget.isCheckedIn;
  }

  @override
  void didUpdateWidget(AgentInfoCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.isCheckedIn != widget.isCheckedIn) {
      _isCheckedIn = widget.isCheckedIn;
    }
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'active':
        return AppColors.success;
      case 'suspended':
        return AppColors.warning;
      case 'cancelled':
        return AppColors.error;
      default:
        return AppColors.success;
    }
  }

  Color? _getLastVisitColor() {
    if (widget.lastVisitColor == null) return null;
    switch (widget.lastVisitColor!.toLowerCase()) {
      case 'green':
        return AppColors.success;
      case 'red':
        return AppColors.error;
      case 'black':
      default:
        return null; // null means use default text color (black)
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppDimensions.padding10(context),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(
          AppDimensions.radius12(context),
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.06),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Stack(
        children: [
          // Main content - Row with Avatar and Agent Details
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Left side - Agent Avatar
              Container(
                width: AppDimensions.iconSize60(context),
                height: AppDimensions.iconSize60(context),
                decoration: BoxDecoration(
                  color: AppColors.primaryBlue,
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: Text(
                    widget.agentInitial,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize24(context),
                      fontWeight: FontWeight.w600,
                      color: AppColors.white,
                    ),
                  ),
                ),
              ),
              SizedBox(width: AppDimensions.spaceSm(context)),

              // Middle section - Agent Details
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Name and Status
                    Row(
                      children: [
                        Text(
                          widget.agentName,
                          style: TextStyle(
                            fontSize: AppDimensions.fontSize18(context),
                            fontWeight: FontWeight.w600,
                            color: AppColors.textBlack87,
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Status Badge
                        Container(
                          padding: EdgeInsets.symmetric(
                            horizontal: AppDimensions.spaceSm(context),
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: _getStatusColor(widget.status),
                            borderRadius: BorderRadius.circular(
                              AppDimensions.radius4(context),
                            ),
                          ),
                          child: Text(
                            widget.status,
                            style: TextStyle(
                              fontSize: AppDimensions.fontSize11(context),
                              fontWeight: FontWeight.w600,
                              color: AppColors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: AppDimensions.spaceXs(context)),

                    // Contact Information Row
                    Row(
                      children: [
                        // Email - Expanded to take more width
                        Expanded(
                          flex: 1,
                          child: Row(
                            children: [
                              Icon(
                                Icons.email_outlined,
                                size: AppDimensions.iconSize16(context),
                                color: AppColors.textSecondary,
                              ),
                              SizedBox(width: AppDimensions.spaceXs(context)),
                              Flexible(
                                child: Text(
                                  widget.email,
                                  style: TextStyle(
                                    fontSize: AppDimensions.fontSize13(context),
                                    color: widget.isEmailValid 
                                        ? AppColors.textBlack87 
                                        : AppColors.error,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceMd(context)),
                        // Phone - Smaller width
                        Expanded(
                          flex: 3,
                          child: Row(
                            children: [
                              Icon(
                                Icons.phone_outlined,
                                size: AppDimensions.iconSize16(context),
                                color: AppColors.textSecondary,
                              ),
                              SizedBox(width: AppDimensions.spaceXs(context)),
                              Flexible(
                                child: Text(
                                  widget.phone,
                                  style: TextStyle(
                                    fontSize: AppDimensions.fontSize13(context),
                                    color: AppColors.textSecondary,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: AppDimensions.spaceMd(context)),

                    // Additional Info - Evenly distributed across full width
                    Row(
                      children: [
                        // Beneficiary Info
                        Expanded(
                          child: _buildInfoItemWithIcon(
                            context,
                            Icons.person_outline,
                            'Marketing Rep',
                            widget.beneficiaryInfo,
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Hours
                        Expanded(
                          child: _buildInfoItemWithIcon(
                            context,
                            Icons.access_time,
                            'Hours',
                            widget.hours,
                            textColor: widget.isStoreHoursValid ? null : AppColors.error,
                            showInfoIcon: true,
                            infoIconTooltip: _formatHoursForTooltip(widget.hours),
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Last Visit
                        Expanded(
                          child: _buildInfoItemWithIcon(
                            context,
                            Icons.history,
                            'Last Visit',
                            widget.lastVisit,
                            textColor: _getLastVisitColor(),
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Avg.NB/MO
                        Expanded(
                          child: _buildInfoItemWithIcon(
                            context,
                            Icons.bar_chart_outlined,
                            'Avg.NB/MO',
                            widget.avgNewBusinessPerMonth,
                            textColor: widget.isPremVolValid ? null : AppColors.error,
                          ),
                        ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Contract
                        Expanded(
                          child: _buildInfoItemWithIcon(
                            context,
                            Icons.description_outlined,
                            'Contract',
                            widget.contractStatus,
                            textColor: widget.isContractStatusValid ? null : AppColors.error,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),

          // Right side - Action Buttons (Positioned as overlay in Stack)
          Positioned(
            right: 0,
            top: 0,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Check In/Out Toggle
                Row(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.start,
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    // Label with fixed width to prevent layout shift
                    SizedBox(
                      width: 75, // Fixed width to accommodate both "Check In" and "Check Out"
                      child: Text(
                        _isCheckedIn ? 'Check Out' : 'Check In',
                        style: TextStyle(
                          fontSize: AppDimensions.fontSize13(context),
                          fontWeight: FontWeight.w400, // Not bold - regular weight
                          color: AppColors.textBlack87,
                        ),
                        textAlign: TextAlign.left,
                      ),
                    ),
                    // Toggle Switch with negative margin to reduce spacing
                    Transform.translate(
                      offset: const Offset(-8, 0), // Move switch 8px closer to label
                      child: Theme(
                        data: Theme.of(context).copyWith(
                          switchTheme: SwitchThemeData(
                            thumbColor: WidgetStateProperty.resolveWith<Color>(
                              (Set<WidgetState> states) {
                                if (states.contains(WidgetState.selected)) {
                                  return AppColors.white; // White thumb when ON (green background)
                                }
                                // Inactive state - blue thumb when OFF
                                return AppColors.primaryBlue;
                              },
                            ),
                            trackColor: WidgetStateProperty.resolveWith<Color>(
                              (Set<WidgetState> states) {
                                if (states.contains(WidgetState.selected)) {
                                  // Green background when toggle is ON
                                  return AppColors.success;
                                }
                                // Inactive state - white background with blue border when OFF
                                return AppColors.white;
                              },
                            ),
                            trackOutlineColor: WidgetStateProperty.resolveWith<Color>(
                              (Set<WidgetState> states) {
                                if (states.contains(WidgetState.selected)) {
                                  // Blue border when toggle is ON (active/green state)
                                  return AppColors.success;
                                }
                                // Blue border when toggle is OFF (inactive state)
                                return AppColors.primaryBlue;
                              },
                            ),
                            trackOutlineWidth: WidgetStateProperty.resolveWith<double>(
                              (Set<WidgetState> states) {
                                if (states.contains(WidgetState.selected)) {
                                  // Thicker blue border when toggle is ON (green state) for better visibility
                                  return 2.0;
                                }
                                // Standard border width when toggle is OFF
                                return 1.5;
                              },
                            ),
                          ),
                        ),
                        child: Switch(
                          value: _isCheckedIn,
                          onChanged: (value) async {
                            // Update local state optimistically
                            // The state will be synced with widget.isCheckedIn via didUpdateWidget
                            // after the async operation completes
                            setState(() {
                              _isCheckedIn = value;
                            });
                            // Call callback if provided - this will handle validation and check-in
                            if (widget.onCheckInToggle != null) {
                              // Call the async callback and wait for it to complete
                              // The widget state will be updated via didUpdateWidget when
                              // the view model's isCheckedIn property changes
                              await widget.onCheckInToggle!(value);
                              // After callback completes, sync with widget state
                              if (mounted) {
                                setState(() {
                                  _isCheckedIn = widget.isCheckedIn;
                                });
                              }
                            }
                          },
                        ),
                      ),
                    ),
                  ],
                ),
                SizedBox(width: AppDimensions.spaceSm(context)),
                // Refresh Button
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: AppColors.grey200,
                    borderRadius: BorderRadius.circular(
                      AppDimensions.radius8(context),
                    ),
                  ),
                  child: IconButton(
                    padding: EdgeInsets.zero,
                    onPressed: widget.onRefresh,
                    icon: Icon(
                      Icons.refresh_outlined,
                      size: AppDimensions.iconSize18(context),
                      color: AppColors.primaryBlue,
                    ),
                    tooltip: 'Refresh',
                  ),
                ),
                SizedBox(width: AppDimensions.spaceXs(context)),
                // Statistics Button
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: AppColors.grey200,
                    borderRadius: BorderRadius.circular(
                      AppDimensions.radius8(context),
                    ),
                  ),
                  child: IconButton(
                    padding: EdgeInsets.zero,
                    onPressed: widget.onStatistics,
                    icon: Icon(
                      Icons.bar_chart,
                      size: AppDimensions.iconSize18(context),
                      color: AppColors.primaryBlue,
                    ),
                    tooltip: 'Statistics',
                  ),
                ),
                SizedBox(width: AppDimensions.spaceXs(context)),
                // Edit Button
                Material(
                  key: widget.editButtonKey,
                  color: AppColors.primaryBlue,
                  borderRadius: BorderRadius.circular(
                    AppDimensions.radius8(context), // Removed the size for the positional fix JOE
                  ),
                  child: InkWell(
                    onTap: widget.onEdit,
                    borderRadius: BorderRadius.circular(
                      AppDimensions.radius8(context),
                    ),
                    child: Container(
                      height: 36,
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      alignment: Alignment.center,
                      child: Text(
                        'Edit',
                        style: TextStyle(
                          fontSize: AppDimensions.fontSize13(context),
                          fontWeight: FontWeight.w600,
                          color: AppColors.white,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Format hours for tooltip display (one day per line)
  /// Reorders to: Mon-Fri first, Sat second, Sun third
  /// Ensures Sun is on its own line in tooltip (even if it's on same line as Sat in source)
  String _formatHoursForTooltip(String hours) {
    if (!hours.contains('\n')) return hours;
    
    final lines = hours.split('\n');
    String? monFriLine;
    String? satLine;
    String? sunLine;
    
    for (var line in lines) {
      final trimmedLine = line.trim();
      if (trimmedLine.isEmpty) continue;
      
      // Remove space before colon if present (for consistency)
      String formattedLine = trimmedLine.replaceAll(' :', ':');
      
      // Check if this line contains both Sat and Sun (they might be on same line)
      if (formattedLine.contains('Sat') && formattedLine.contains('Sun')) {
        // Split at "Sun:" to separate Sat and Sun
        final sunIndex = formattedLine.indexOf('Sun:');
        if (sunIndex > 0) {
          satLine = formattedLine.substring(0, sunIndex).trim();
          sunLine = formattedLine.substring(sunIndex).trim();
        }
      } else if (formattedLine.startsWith('Mon-Fri')) {
        monFriLine = formattedLine;
      } else if (formattedLine.startsWith('Sat')) {
        satLine = formattedLine;
      } else if (formattedLine.startsWith('Sun')) {
        sunLine = formattedLine;
      }
    }
    
    // Build result in desired order: Mon-Fri, Sat, Sun (each on separate line)
    final orderedLines = <String>[];
    if (monFriLine != null) orderedLines.add(monFriLine);
    if (satLine != null) orderedLines.add(satLine);
    if (sunLine != null) orderedLines.add(sunLine);
    
    // If no matches found, return original format
    if (orderedLines.isEmpty) {
      return hours;
    }
    
    return orderedLines.join('\n');
  }

  /// Show hours details tooltip above the info icon
  void _showHoursDetailsTooltip(BuildContext context, RenderBox renderBox, String hoursDetails) {
    final overlay = Overlay.of(context);
    late OverlayEntry overlayEntry;
    
    overlayEntry = OverlayEntry(
      builder: (context) => _HoursTooltipOverlay(
        renderBox: renderBox,
        hoursDetails: hoursDetails,
        onDismiss: () {
          if (overlayEntry.mounted) {
            overlayEntry.remove();
          }
        },
      ),
    );
    overlay.insert(overlayEntry);
    
    // Auto-dismiss after 5 seconds or on tap outside
    Future.delayed(const Duration(seconds: 5), () {
      if (overlayEntry.mounted) {
        overlayEntry.remove();
      }
    });
  }

  Widget _buildInfoItemWithIcon(
    BuildContext context,
    IconData icon,
    String label,
    String value, {
    Color? textColor,
    bool showInfoIcon = false,
    String? infoIconTooltip,
  }) {
    // Format hours to combine Mon-Fri and Sat on one line, Sun on next line
    String displayValue = value;
    int maxLines = 1;
    if (label == 'Hours' && value.contains('\n')) {
      // Split into lines and format each line
      final lines = value.split('\n');
      final formattedLines = <String>[];
      
      for (var line in lines) {
        if (line.trim().isNotEmpty) {
          // Remove space before opening parenthesis to match Figma: "Mon-Fri(..." not "Mon-Fri (..."
          String formattedLine = line.trim().replaceAll(' (', '(');
          formattedLines.add(formattedLine);
        }
      }
      
      // Combine Mon-Fri and Sat on one line, Sun on next line
      if (formattedLines.length >= 3) {
        // Mon-Fri, Sat, Sun -> "Mon-Fri(...) Sat(...)" and "Sun(...)"
        displayValue = '${formattedLines[0]} ${formattedLines[1]}\n${formattedLines[2]}';
        maxLines = 2;
      } else if (formattedLines.length == 2) {
        // If only 2 lines, combine them
        displayValue = formattedLines.join(' ');
        maxLines = 1;
      } else if (formattedLines.isNotEmpty) {
        displayValue = formattedLines.join('\n');
        maxLines = formattedLines.length > 1 ? 2 : 1;
      }
    }
    
    Widget content = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Icon on the left - aligned to top
        Icon(
          icon,
          size: AppDimensions.iconSize18(context),
          color: AppColors.textSecondary,
        ),
        SizedBox(width: AppDimensions.spaceXs(context)),
        // Label and Value stacked vertically on the right - Expanded to use full available width
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              // Label - Fixed height container to ensure all labels align on same baseline
              SizedBox(
                height: AppDimensions.fontSize13(context) * 1.2, // Fixed height for label
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize13(context),
                        fontWeight: FontWeight.w500,
                        color: AppColors.textBlack87,
                        height: 1.2, // Line height to match container
                      ),
                    ),
                    // Info icon for Hours field
                    if (showInfoIcon && infoIconTooltip != null && infoIconTooltip.isNotEmpty) ...[
                      SizedBox(width: 4),
                      _InfoIconWithTooltip(
                        hoursDetails: infoIconTooltip!,
                        onTap: (renderBox) => _showHoursDetailsTooltip(context, renderBox, infoIconTooltip!),
                      ),
                    ],
                  ],
                ),
              ),
              SizedBox(height: 2),
              // Value - can be multi-line for hours
              Text(
                displayValue,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize13(context),
                  color: textColor ?? AppColors.textSecondary,
                ),
                maxLines: maxLines,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ],
    );

    return content;
  }
}

/// Info icon widget that can show tooltip on tap
class _InfoIconWithTooltip extends StatelessWidget {
  final String hoursDetails;
  final void Function(RenderBox) onTap;

  const _InfoIconWithTooltip({
    required this.hoursDetails,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final GlobalKey iconKey = GlobalKey();
    return GestureDetector(
      onTap: () {
        final RenderBox? renderBox = iconKey.currentContext?.findRenderObject() as RenderBox?;
        if (renderBox != null) {
          onTap(renderBox);
        }
      },
      child: Icon(
        Icons.info_outline,
        key: iconKey,
        size: AppDimensions.iconSize16(context),
        color: AppColors.textSecondary,
      ),
    );
  }
}

/// Tooltip overlay widget for displaying hours details
class _HoursTooltipOverlay extends StatelessWidget {
  final RenderBox renderBox;
  final String hoursDetails;
  final VoidCallback onDismiss;

  const _HoursTooltipOverlay({
    required this.renderBox,
    required this.hoursDetails,
    required this.onDismiss,
  });

  @override
  Widget build(BuildContext context) {
    final size = renderBox.size;
    final offset = renderBox.localToGlobal(Offset.zero);
    
    // Calculate tooltip size based on content
    final textPainter = TextPainter(
      text: TextSpan(
        text: hoursDetails,
        style: TextStyle(
          fontSize: AppDimensions.fontSize13(context),
          color: AppColors.white,
          height: 1.4,
        ),
      ),
      textDirection: TextDirection.ltr,
      maxLines: null,
    );
    textPainter.layout(maxWidth: 200);
    final tooltipWidth = textPainter.size.width + 24; // Add padding
    final tooltipHeight = textPainter.size.height + 16; // Add padding
    
    // Position tooltip above the icon, centered horizontally
    final tooltipLeft = offset.dx + (size.width / 2) - (tooltipWidth / 2);
    final tooltipTop = offset.dy - tooltipHeight - 8; // 8px gap above the icon
    
    return Stack(
      children: [
        // Tap outside to dismiss
        GestureDetector(
          onTap: onDismiss,
          child: Container(
            color: Colors.transparent,
            width: MediaQuery.of(context).size.width,
            height: MediaQuery.of(context).size.height,
          ),
        ),
        // Tooltip positioned above the icon
        Positioned(
          left: tooltipLeft.clamp(8.0, MediaQuery.of(context).size.width - tooltipWidth - 8),
          top: tooltipTop.clamp(8.0, MediaQuery.of(context).size.height - tooltipHeight - 8),
          child: Material(
            elevation: 4,
            borderRadius: BorderRadius.circular(4),
            color: const Color(0xFF424242), // Dark grey background like in screenshot
            child: Container(
              constraints: BoxConstraints(maxWidth: 200),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Text(
                hoursDetails,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize13(context),
                  color: AppColors.white,
                  height: 1.4,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
