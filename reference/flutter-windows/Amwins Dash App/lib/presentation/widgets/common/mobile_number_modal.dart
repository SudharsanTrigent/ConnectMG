import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../../core/themes/text_styles.dart';

/// Modal widget for entering/editing mobile number
class MobileNumberModal {
  /// Show mobile number modal
  /// Returns the entered mobile number if user clicks OK, null if cancelled
  static Future<String?> show({
    required BuildContext context,
    String? initialValue,
  }) async {
    return showDialog<String?>(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext context) {
        return _MobileNumberModalContent(initialValue: initialValue);
      },
    );
  }
}

/// Internal widget that handles the modal content
class _MobileNumberModalContent extends StatefulWidget {
  final String? initialValue;

  const _MobileNumberModalContent({this.initialValue});

  @override
  State<_MobileNumberModalContent> createState() => _MobileNumberModalContentState();
}

class _MobileNumberModalContentState extends State<_MobileNumberModalContent> {
  late final TextEditingController _controller;
  final FocusNode _focusNode = FocusNode();

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialValue ?? '');
    // Auto-focus the input field
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _focusNode.requestFocus();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  bool _isValid() {
    final text = _controller.text.trim();
    return text.length == 10 && RegExp(r'^\d+$').hasMatch(text);
  }

  void _handleOk() {
    final mobileNumber = _controller.text.trim();
    if (_isValid()) {
      Navigator.of(context).pop(mobileNumber);
    }
  }

  void _handleCancel() {
    Navigator.of(context).pop(null);
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      child: Material(
        elevation: 8,
        borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
        shadowColor: AppColors.black.withValues(alpha: 0.2),
        child: Container(
          width: 400,
          decoration: BoxDecoration(
            color: AppColors.white,
            borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Title
              Padding(
                padding: EdgeInsets.all(AppDimensions.spaceLg(context)),
                child: Text(
                  'Enter 10 digit Mobile #',
                  style: AppTextStyles.bodyLarge(context).copyWith(
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimaryDark,
                  ),
                ),
              ),
              
              // Input field
              Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                ),
                child: TextField(
                  controller: _controller,
                  focusNode: _focusNode,
                  keyboardType: TextInputType.phone,
                  inputFormatters: [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(10),
                  ],
                  decoration: InputDecoration(
                    hintText: 'Enter here',
                    hintStyle: AppTextStyles.bodyMedium(context).copyWith(
                      color: AppColors.textHint,
                    ),
                    prefixIcon: Icon(
                      Icons.phone,
                      color: AppColors.textSecondary,
                      size: AppDimensions.iconSize20(context),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: BorderSide(
                        color: AppColors.border,
                        width: 1,
                      ),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: BorderSide(
                        color: AppColors.border,
                        width: 1,
                      ),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: BorderSide(
                        color: AppColors.primaryBlue,
                        width: 2,
                      ),
                    ),
                    contentPadding: EdgeInsets.symmetric(
                      horizontal: AppDimensions.spaceMd(context),
                      vertical: AppDimensions.spaceMd(context),
                    ),
                  ),
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    color: AppColors.textPrimaryDark,
                  ),
                  onChanged: (value) {
                    setState(() {});
                  },
                  onSubmitted: (value) {
                    if (_isValid()) {
                      _handleOk();
                    }
                  },
                ),
              ),
              
              SizedBox(height: AppDimensions.spaceLg(context)),
              
              // Buttons
              Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    // Cancel button
                    TextButton(
                      onPressed: _handleCancel,
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.symmetric(
                          horizontal: AppDimensions.spaceLg(context),
                          vertical: AppDimensions.spaceMd(context),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(
                            AppDimensions.radius8(context),
                          ),
                        ),
                      ),
                      child: Text(
                        'Cancel',
                        style: AppTextStyles.bodyMedium(context).copyWith(
                          color: AppColors.textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                    
                    SizedBox(width: AppDimensions.spaceMd(context)),
                    
                    // OK button
                    ElevatedButton(
                      onPressed: _isValid() ? _handleOk : null,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primaryBlue,
                        foregroundColor: AppColors.white,
                        disabledBackgroundColor: AppColors.border,
                        disabledForegroundColor: AppColors.textSecondary,
                        padding: EdgeInsets.symmetric(
                          horizontal: AppDimensions.spaceLg(context),
                          vertical: AppDimensions.spaceMd(context),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(
                            AppDimensions.radius8(context),
                          ),
                        ),
                      ),
                      child: Text(
                        'Ok',
                        style: AppTextStyles.bodyMedium(context).copyWith(
                          color: AppColors.white,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              
              SizedBox(height: AppDimensions.spaceLg(context)),
            ],
          ),
        ),
      ),
    );
  }
}
