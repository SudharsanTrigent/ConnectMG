import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/themes/app_dimensions.dart';

/// Modal widget to display check-in/check-out errors and success messages
class CheckInErrorModalWidget {
  /// Show error modal
  static void show({
    required BuildContext context,
    required String errorMessage,
  }) {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Row(
            children: [
              Icon(
                Icons.error_outline,
                color: AppColors.errorRed,
                size: AppDimensions.iconSize24(context),
              ),
              SizedBox(width: AppDimensions.spaceSm(context)),
              Text(
                'Check-In Error',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize18(context),
                  fontWeight: FontWeight.bold,
                  color: AppColors.errorRed,
                ),
              ),
            ],
          ),
          content: Text(
            errorMessage,
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              color: AppColors.textPrimary,
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text(
                'OK',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.primaryBlue,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(
              AppDimensions.radius8(context),
            ),
          ),
        );
      },
    );
  }

  /// Show success modal
  static void showSuccess({
    required BuildContext context,
    required String message,
  }) {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Row(
            children: [
              Icon(
                Icons.check_circle_outline,
                color: AppColors.success,
                size: AppDimensions.iconSize24(context),
              ),
              SizedBox(width: AppDimensions.spaceSm(context)),
              Text(
                'Success',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize18(context),
                  fontWeight: FontWeight.bold,
                  color: AppColors.success,
                ),
              ),
            ],
          ),
          content: Text(
            message,
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              color: AppColors.textPrimary,
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text(
                'OK',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize14(context),
                  color: AppColors.primaryBlue,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(
              AppDimensions.radius8(context),
            ),
          ),
        );
      },
    );
  }
}
