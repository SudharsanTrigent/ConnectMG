import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Contact data model for editing
class ContactEditData {
  final int contactIndex; // 0-based index in the Contacts array
  final String name;
  final String title;
  final String email;

  ContactEditData({
    required this.contactIndex,
    required this.name,
    required this.title,
    required this.email,
  });
}

/// Modal dialog widget for editing contact details
/// Positioned to the left of the edit icon with an arrow pointing to it
class ContactEditModalWidget {
  /// Show contact edit modal dialog
  /// 
  /// [context] - BuildContext to show the dialog
  /// [editIconKey] - GlobalKey of the edit icon to position modal relative to it
  /// [contactData] - Contact data to edit
  /// [onUpdate] - Callback when Update button is pressed
  /// [onDelete] - Callback when Delete button is pressed
  static Future<void> show({
    required BuildContext context,
    GlobalKey? editIconKey,
    required ContactEditData contactData,
    required Function(ContactEditData updatedData) onUpdate,
    required Function(int contactIndex) onDelete,
  }) async {
    final screenSize = MediaQuery.of(context).size;
    
    // Fixed dimensions based on Figma - larger modal for better field visibility
    final modalWidth = 350.0;
    final modalHeight = 300.0;
    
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
        return _ContactEditModalContent(
          modalWidth: modalWidth,
          modalHeight: modalHeight,
          leftPosition: leftPosition,
          topPosition: topPosition,
          editIconKey: editIconKey,
          contactData: contactData,
          onUpdate: onUpdate,
          onDelete: onDelete,
        );
      },
    );
  }
}

/// Internal widget that handles the edit form
class _ContactEditModalContent extends StatefulWidget {
  final double modalWidth;
  final double modalHeight;
  final double leftPosition;
  final double topPosition;
  final GlobalKey? editIconKey;
  final ContactEditData contactData;
  final Function(ContactEditData updatedData) onUpdate;
  final Function(int contactIndex) onDelete;

  const _ContactEditModalContent({
    required this.modalWidth,
    required this.modalHeight,
    required this.leftPosition,
    required this.topPosition,
    this.editIconKey,
    required this.contactData,
    required this.onUpdate,
    required this.onDelete,
  });

  @override
  State<_ContactEditModalContent> createState() => _ContactEditModalContentState();
}

class _ContactEditModalContentState extends State<_ContactEditModalContent> {
  late TextEditingController _nameController;
  late TextEditingController _titleController;
  late TextEditingController _emailController;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.contactData.name);
    _titleController = TextEditingController(text: widget.contactData.title);
    _emailController = TextEditingController(text: widget.contactData.email);
  }

  @override
  void dispose() {
    _nameController.dispose();
    _titleController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  void _handleUpdate() {
    final updatedData = ContactEditData(
      contactIndex: widget.contactData.contactIndex,
      name: _nameController.text.trim(),
      title: _titleController.text.trim(),
      email: _emailController.text.trim(),
    );
    widget.onUpdate(updatedData);
    Navigator.of(context).pop();
  }

  void _handleDelete() {
    widget.onDelete(widget.contactData.contactIndex);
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
    
    return GestureDetector(
      onTap: () => Navigator.of(context).pop(),
      behavior: HitTestBehavior.opaque,
      child: Material(
        color: Colors.transparent,
        child: Stack(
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
                    borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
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
                    borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Form content - centered with padding
                        Expanded(
                          child: Center(
                            child: SingleChildScrollView(
                              padding: EdgeInsets.symmetric(
                                horizontal: AppDimensions.spaceMd(context),
                                vertical: AppDimensions.spaceMd(context),
                              ),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  // Name field
                                  _buildTextField(
                                    context,
                                    controller: _nameController,
                                    label: 'Name',
                                    icon: Icons.person_outline,
                                  ),
                                  SizedBox(height: AppDimensions.spaceMd(context)),
                                  // Title field
                                  _buildTextField(
                                    context,
                                    controller: _titleController,
                                    label: 'Title',
                                    icon: Icons.person_outline,
                                  ),
                                  SizedBox(height: AppDimensions.spaceMd(context)),
                                  // Email field
                                  _buildTextField(
                                    context,
                                    controller: _emailController,
                                    label: 'Email',
                                    icon: Icons.email_outlined,
                                    keyboardType: TextInputType.emailAddress,
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        // Footer buttons
                        Container(
                          padding: EdgeInsets.all(AppDimensions.spaceMd(context)),
                          decoration: BoxDecoration(
                            // border: Border(  // Border commmented by joe to follow figme 
                            //   top: BorderSide(
                            //     color: AppColors.border,
                            //     width: 1,
                            //   ),
                            // ),
                          ),
                          child: Row(
                            children: [
                              // Delete button
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: _handleDelete,
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.grey200,
                                    padding: EdgeInsets.symmetric(
                                      vertical: AppDimensions.spaceSm(context),
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                                    ),
                                  ),
                                  child: Text(
                                    'Delete',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      color: AppColors.black,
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
    required TextEditingController controller,
    required String label,
    required IconData icon,
    TextInputType? keyboardType,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Icon on the left
        Padding(
          padding: EdgeInsets.only(
            top: AppDimensions.spaceSm(context),
            right: AppDimensions.spaceSm(context),
          ),
          child: Icon(
            icon,
            size: AppDimensions.iconSize20(context),
            color: AppColors.textSecondary,
          ),
        ),
        // Text field - expanded to fill available space
        Expanded(
          child: TextField(
            controller: controller,
            keyboardType: keyboardType,
            maxLines: null, // Allow multiple lines if needed
            decoration: InputDecoration(
              labelText: label,
              labelStyle: TextStyle(
                fontSize: AppDimensions.fontSize14(context),
                color: AppColors.textSecondary,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                borderSide: BorderSide(color: AppColors.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                borderSide: BorderSide(color: AppColors.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                borderSide: BorderSide(color: AppColors.primaryBlue, width: 2),
              ),
              contentPadding: EdgeInsets.symmetric(
                horizontal: AppDimensions.spaceSm(context),
                vertical: AppDimensions.spaceMd(context),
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
