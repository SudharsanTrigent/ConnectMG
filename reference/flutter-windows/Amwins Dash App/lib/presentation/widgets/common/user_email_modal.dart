import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../../core/themes/text_styles.dart';

/// Modal for entering/editing the user's email address
class UserEmailModal {
  /// Returns the entered email if OK, null if cancelled
  static Future<String?> show({
    required BuildContext context,
    String? initialValue,
  }) async {
    return showDialog<String?>(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext context) {
        return _UserEmailModalContent(initialValue: initialValue);
      },
    );
  }
}

class _UserEmailModalContent extends StatefulWidget {
  final String? initialValue;

  const _UserEmailModalContent({this.initialValue});

  @override
  State<_UserEmailModalContent> createState() => _UserEmailModalContentState();
}

class _UserEmailModalContentState extends State<_UserEmailModalContent> {
  late final TextEditingController _controller;
  final FocusNode _focusNode = FocusNode();

  static final RegExp _emailPattern = RegExp(
    r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$',
  );

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialValue ?? '');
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
    return _emailPattern.hasMatch(text);
  }

  void _handleOk() {
    if (_isValid()) {
      Navigator.of(context).pop(_controller.text.trim());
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
              Padding(
                padding: EdgeInsets.all(AppDimensions.spaceLg(context)),
                child: Text(
                  'Enter your Email',
                  style: AppTextStyles.bodyLarge(context).copyWith(
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimaryDark,
                  ),
                ),
              ),
              Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                ),
                child: TextField(
                  controller: _controller,
                  focusNode: _focusNode,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(
                    hintText: 'name@example.com',
                    hintStyle: AppTextStyles.bodyMedium(context).copyWith(
                      color: AppColors.textHint,
                    ),
                    prefixIcon: Icon(
                      Icons.email_outlined,
                      color: AppColors.textSecondary,
                      size: AppDimensions.iconSize20(context),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: const BorderSide(
                        color: AppColors.border,
                        width: 1,
                      ),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: const BorderSide(
                        color: AppColors.border,
                        width: 1,
                      ),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(
                        AppDimensions.radius8(context),
                      ),
                      borderSide: const BorderSide(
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
                  onChanged: (_) => setState(() {}),
                  onSubmitted: (_) {
                    if (_isValid()) _handleOk();
                  },
                ),
              ),
              SizedBox(height: AppDimensions.spaceLg(context)),
              Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton(
                      onPressed: _handleCancel,
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.symmetric(
                          horizontal: AppDimensions.spaceLg(context),
                          vertical: AppDimensions.spaceMd(context),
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
