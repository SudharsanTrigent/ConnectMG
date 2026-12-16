import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Modal type enum
enum RaterCompetitorsModalType {
  rater, // Single select
  competitors, // Multi-select
}

/// Competitor item model
class CompetitorItem {
  final String id;
  final String name;
  final String state;
  final bool isSelected;

  CompetitorItem({
    required this.id,
    required this.name,
    required this.state,
    this.isSelected = false,
  });

  CompetitorItem copyWith({bool? isSelected}) {
    return CompetitorItem(
      id: id,
      name: name,
      state: state,
      isSelected: isSelected ?? this.isSelected,
    );
  }
}

/// Reusable modal widget for Rater (single select) and Competitors (multi-select)
/// Positioned to the right of the edit icon with an arrow pointing to it
class RaterCompetitorsModalWidget {
  /// Show rater/competitors modal dialog
  /// 
  /// [context] - BuildContext to show the dialog
  /// [type] - Modal type (rater or competitors)
  /// [editIconKey] - GlobalKey of the edit icon to position modal relative to it
  /// [currentRater] - Current selected rater value (for rater type)
  /// [competitors] - List of all competitors with selection state (for competitors type)
  /// [onUpdate] - Callback when Update button is pressed
  static Future<void> show({
    required BuildContext context,
    required RaterCompetitorsModalType type,
    GlobalKey? editIconKey,
    String? currentRater,
    List<CompetitorItem>? competitors,
    required Function(String? selectedRater, List<CompetitorItem>? selectedCompetitors) onUpdate,
  }) async {
    final screenSize = MediaQuery.of(context).size;
    
    // Fixed dimensions based on Figma
    final modalWidth = 300.0;
    final modalHeight = 400.0;
    
    // Calculate position based on edit icon (position to the left)
    double leftPosition = screenSize.width * 0.1; // Fallback
    double topPosition = screenSize.height * 0.3; // Fallback
    
    // Add margin from top to avoid navbar overlap
    const topMargin = 80.0;
    
    if (editIconKey?.currentContext != null) {
      final RenderBox? renderBox = editIconKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final iconPosition = renderBox.localToGlobal(Offset.zero);
        final iconSize = renderBox.size;
        
        const spacing = 8.0;
        // Position modal to the left of the icon
        leftPosition = iconPosition.dx - modalWidth - spacing;
        
        // Center vertically with the icon, but ensure minimum top margin
        topPosition = iconPosition.dy + (iconSize.height / 2) - (modalHeight / 2);
        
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
        return _RaterCompetitorsModalContent(
          type: type,
          modalWidth: modalWidth,
          modalHeight: modalHeight,
          leftPosition: leftPosition,
          topPosition: topPosition,
          editIconKey: editIconKey,
          currentRater: currentRater,
          competitors: competitors,
          onUpdate: onUpdate,
        );
      },
    );
  }
}

/// Internal widget that handles the modal content
class _RaterCompetitorsModalContent extends StatefulWidget {
  final RaterCompetitorsModalType type;
  final double modalWidth;
  final double modalHeight;
  final double leftPosition;
  final double topPosition;
  final GlobalKey? editIconKey;
  final String? currentRater;
  final List<CompetitorItem>? competitors;
  final Function(String? selectedRater, List<CompetitorItem>? selectedCompetitors) onUpdate;

  const _RaterCompetitorsModalContent({
    required this.type,
    required this.modalWidth,
    required this.modalHeight,
    required this.leftPosition,
    required this.topPosition,
    this.editIconKey,
    this.currentRater,
    this.competitors,
    required this.onUpdate,
  });

  @override
  State<_RaterCompetitorsModalContent> createState() => _RaterCompetitorsModalContentState();
}

class _RaterCompetitorsModalContentState extends State<_RaterCompetitorsModalContent> {
  // Rater options (predefined list)
  static const List<String> _raterOptions = [
    'ITC',
    'AmWINS Rater',
    'Quick Quote',
    'FSC',
    'Quomation',
    'Accu-Auto',
    'CCI',
    'EZLYNX',
    'PL Rater',
    'Other',
    'None',
  ];

  // State for rater (single select)
  String? _selectedRater;

  // State for competitors (multi-select)
  List<CompetitorItem> _competitorsList = [];
  bool _selectAllChecked = false;

  @override
  void initState() {
    super.initState();
    _initializeState();
  }

  void _initializeState() {
    if (widget.type == RaterCompetitorsModalType.rater) {
      // Initialize with current rater value
      // Normalize the rater value to match one of the options (case-insensitive, trimmed)
      if (widget.currentRater != null && widget.currentRater!.isNotEmpty) {
        final trimmedRater = widget.currentRater!.trim();
        // Find matching option (case-insensitive comparison)
        final matchingOptions = _raterOptions.where(
          (option) => option.trim().toLowerCase() == trimmedRater.toLowerCase(),
        );
        if (matchingOptions.isNotEmpty) {
          _selectedRater = matchingOptions.first;
        } else {
          // No match found - value doesn't match any option
          print('RaterCompetitorsModal: No matching option found for "$trimmedRater"');
          _selectedRater = null;
        }
      } else {
        _selectedRater = null;
      }
    } else {
      // Initialize competitors list
      _competitorsList = widget.competitors?.map((c) => c.copyWith()).toList() ?? [];
      _updateSelectAllState();
    }
  }

  void _updateSelectAllState() {
    if (_competitorsList.isEmpty) {
      _selectAllChecked = false;
      return;
    }
    _selectAllChecked = _competitorsList.every((c) => c.isSelected);
  }

  void _toggleSelectAll() {
    setState(() {
      _selectAllChecked = !_selectAllChecked;
      _competitorsList = _competitorsList.map((c) => c.copyWith(isSelected: _selectAllChecked)).toList();
    });
  }

  void _toggleCompetitor(int index) {
    setState(() {
      _competitorsList[index] = _competitorsList[index].copyWith(
        isSelected: !_competitorsList[index].isSelected,
      );
      _updateSelectAllState();
    });
  }

  void _handleUpdate() {
    if (widget.type == RaterCompetitorsModalType.rater) {
      widget.onUpdate(_selectedRater, null);
    } else {
      widget.onUpdate(null, _competitorsList);
    }
    Navigator.of(context).pop();
  }

  void _handleCancel() {
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    // Calculate arrow position relative to edit icon
    double arrowTop = widget.topPosition + (widget.modalHeight / 2);
    double arrowLeft = widget.leftPosition + widget.modalWidth;
    
    if (widget.editIconKey?.currentContext != null) {
      final RenderBox? renderBox = widget.editIconKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final iconPosition = renderBox.localToGlobal(Offset.zero);
        final iconSize = renderBox.size;
        // Arrow should point to the center of the edit icon
        arrowTop = iconPosition.dy + (iconSize.height / 2);
      }
    }
    
    return Stack(
      children: [
        // Arrow pointing to edit icon (right-pointing arrow)
        if (widget.editIconKey != null)
          Positioned(
            left: arrowLeft - 8,
            top: arrowTop - 8,
            child: CustomPaint(
              size: const Size(16, 16),
              painter: _RightArrowPainter(),
            ),
          ),
        // Modal content
        Positioned(
          left: widget.leftPosition,
          top: widget.topPosition,
          child: Material(
            color: Colors.transparent,
            child: Container(
              width: widget.modalWidth,
              height: widget.modalHeight,
              decoration: BoxDecoration(
                color: AppColors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.black.withValues(alpha: 0.15),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Content area with scroll
                  Expanded(
                    child: SingleChildScrollView(
                      child: Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: AppDimensions.spaceSm(context),
                          vertical: AppDimensions.spaceSm(context),
                        ),
                        child: widget.type == RaterCompetitorsModalType.rater
                            ? _buildRaterContent()
                            : _buildCompetitorsContent(),
                      ),
                    ),
                  ),
                  // Bottom buttons
                  _buildBottomButtons(),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRaterContent() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: _raterOptions.map((option) {
        // Case-insensitive and trimmed comparison
        final isSelected = _selectedRater != null &&
            _selectedRater!.trim().toLowerCase() == option.trim().toLowerCase();
        return InkWell(
          onTap: () {
            setState(() {
              _selectedRater = option;
            });
          },
          child: Container(
            padding: EdgeInsets.symmetric(
              horizontal: AppDimensions.spaceSm(context),
              vertical: AppDimensions.spaceSm(context),
            ),
            decoration: BoxDecoration(
              color: isSelected ? AppColors.primaryBlue.withValues(alpha: 0.1) : Colors.transparent,
              borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
            ),
            child: Row(
              children: [
                // Radio button indicator
                Container(
                  width: 16,
                  height: 16,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: isSelected ? AppColors.primaryBlue : AppColors.border,
                      width: 2,
                    ),
                    color: isSelected ? AppColors.primaryBlue : Colors.transparent,
                  ),
                  child: isSelected
                      ? Center(
                          child: Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.white,
                            ),
                          ),
                        )
                      : null,
                ),
                SizedBox(width: AppDimensions.spaceSm(context)),
                Expanded(
                  child: Text(
                    option,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize14(context),
                      color: isSelected ? AppColors.primaryBlue : AppColors.textBlack87,
                      fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildCompetitorsContent() {
    if (_competitorsList.isEmpty) {
      return Padding(
        padding: EdgeInsets.all(AppDimensions.spaceMd(context)),
        child: Text(
          'No competitors available',
          style: TextStyle(
            fontSize: AppDimensions.fontSize14(context),
            color: AppColors.textSecondary,
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Select All option
        InkWell(
          onTap: _toggleSelectAll,
          child: Container(
            padding: EdgeInsets.symmetric(
              horizontal: AppDimensions.spaceSm(context),
              vertical: AppDimensions.spaceSm(context),
            ),
            decoration: BoxDecoration(
              color: _selectAllChecked ? AppColors.primaryBlue.withValues(alpha: 0.1) : Colors.transparent,
              borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
            ),
            child: Row(
              children: [
                Checkbox(
                  value: _selectAllChecked,
                  onChanged: (_) => _toggleSelectAll(),
                  activeColor: AppColors.primaryBlue,
                  checkColor: AppColors.white,
                ),
                Expanded(
                  child: Text(
                    'Select All',
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize14(context),
                      color: _selectAllChecked ? AppColors.primaryBlue : AppColors.textBlack87,
                      fontWeight: _selectAllChecked ? FontWeight.w600 : FontWeight.normal,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        Divider(
          height: 1,
          thickness: 1,
          color: AppColors.border,
        ),
        // Competitors list
        ..._competitorsList.asMap().entries.map((entry) {
          final index = entry.key;
          final competitor = entry.value;
          final isSelected = competitor.isSelected;
          
          return InkWell(
            onTap: () => _toggleCompetitor(index),
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: AppDimensions.spaceSm(context),
                vertical: AppDimensions.spaceSm(context),
              ),
              decoration: BoxDecoration(
                color: isSelected ? AppColors.primaryBlue.withValues(alpha: 0.1) : Colors.transparent,
                borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
              ),
              child: Row(
                children: [
                  Checkbox(
                    value: isSelected,
                    onChanged: (_) => _toggleCompetitor(index),
                    activeColor: AppColors.primaryBlue,
                    checkColor: AppColors.white,
                  ),
                  Expanded(
                    child: Text(
                      competitor.name,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize14(context),
                        color: isSelected ? AppColors.primaryBlue : AppColors.textBlack87,
                        fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }).toList(),
      ],
    );
  }

  Widget _buildBottomButtons() {
    return Container(
      padding: EdgeInsets.all(AppDimensions.spaceSm(context)),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(
            color: AppColors.border,
            width: 1,
          ),
        ),
      ),
      child: Row(
        children: [
          // Cancel button
          Expanded(
            child: OutlinedButton(
              onPressed: _handleCancel,
              style: OutlinedButton.styleFrom(
                padding: EdgeInsets.symmetric(
                  vertical: AppDimensions.spaceSm(context),
                ),
                side: BorderSide(color: AppColors.border),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                ),
              ),
              child: Text(
                'Cancel',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.textBlack87,
                ),
              ),
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          // Update button
          Expanded(
            child: ElevatedButton(
              onPressed: _handleUpdate,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryBlue,
                padding: EdgeInsets.symmetric(
                  vertical: AppDimensions.spaceSm(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                ),
              ),
              child: Text(
                'Update',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Custom painter for drawing the right-pointing arrow
class _RightArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.white
      ..style = PaintingStyle.fill;

    final path = Path();
    // Draw a right-pointing triangle (arrow pointing left to right)
    path.moveTo(size.width, size.height / 2); // Right point (tip of arrow)
    path.lineTo(0, 0); // Top left
    path.lineTo(0, size.height); // Bottom left
    path.close();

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
