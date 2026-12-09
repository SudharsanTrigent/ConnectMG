import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/themes/app_dimensions.dart';
import '../../../core/themes/text_styles.dart';
import 'mobile_number_modal.dart';
import 'user_email_modal.dart';

/// Profile modal widget that displays user info and logout option
class ProfileModal extends StatelessWidget {
  final String userName;
  final String userEmail;
  final String userInitials;
  final String? mobileNumber;
  final VoidCallback onLogout;
  final Future<void> Function(String)? onMobileNumberUpdated;
  final Future<void> Function(String)? onUserEmailUpdated;

  const ProfileModal({
    super.key,
    required this.userName,
    required this.userEmail,
    required this.userInitials,
    this.mobileNumber,
    required this.onLogout,
    this.onMobileNumberUpdated,
    this.onUserEmailUpdated,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      elevation: 8,
      borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
      shadowColor: AppColors.black.withValues(alpha: 0.2),
      child: Container(
        width: 250,
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radius8(context)),
          border: Border.all(
            color: AppColors.border,
            width: 1,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildUserInfoSection(context),
            Container(height: 1, color: AppColors.border),
            _buildEmailSection(context),
            Container(height: 1, color: AppColors.border),
            _buildMobileSection(context),
            Container(height: 1, color: AppColors.border),
            _buildLogoutButton(context),
            Container(height: 1, color: AppColors.border),
            _buildVersionSection(context),
          ],
        ),
      ),
    );
  }

  Widget _buildUserInfoSection(BuildContext context) {
    return Padding(
      padding: EdgeInsets.all(AppDimensions.spaceMd(context)),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: AppColors.primaryBlue,
                width: 2,
              ),
            ),
            child: Center(
              child: Text(
                userInitials,
                style: AppTextStyles.bodyMedium(context).copyWith(
                  color: AppColors.primaryBlue,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          SizedBox(width: AppDimensions.spaceSm(context)),
          Expanded(
            child: Text(
              userName,
              style: AppTextStyles.bodyMedium(context).copyWith(
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimaryDark,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmailSection(BuildContext context) {
    final hasEmail = userEmail.trim().isNotEmpty;
    final displayText = hasEmail ? userEmail : 'Please add your email';

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceMd(context),
        vertical: AppDimensions.spaceSm(context),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Email',
            style: AppTextStyles.bodySmall(context).copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          SizedBox(height: AppDimensions.spaceXs(context)),
          Row(
            children: [
              Expanded(
                child: Text(
                  displayText,
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    fontWeight: FontWeight.w500,
                    color: hasEmail
                        ? AppColors.textPrimaryDark
                        : AppColors.textSecondary,
                    fontStyle: hasEmail ? FontStyle.normal : FontStyle.italic,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              InkWell(
                onTap: () async {
                  final result = await UserEmailModal.show(
                    context: context,
                    initialValue: hasEmail ? userEmail : null,
                  );
                  if (result != null &&
                      result.isNotEmpty &&
                      onUserEmailUpdated != null) {
                    await onUserEmailUpdated!(result);
                  }
                },
                borderRadius:
                    BorderRadius.circular(AppDimensions.radius8(context)),
                child: Padding(
                  padding: EdgeInsets.all(AppDimensions.spaceXs(context)),
                  child: Icon(
                    Icons.edit,
                    size: AppDimensions.iconSize16(context),
                    color: AppColors.primaryBlue,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMobileSection(BuildContext context) {
    final hasNumber = mobileNumber != null && mobileNumber!.isNotEmpty;
    final displayText =
        hasNumber ? mobileNumber! : 'Please add your number';

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceMd(context),
        vertical: AppDimensions.spaceSm(context),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Mobile Number',
            style: AppTextStyles.bodySmall(context).copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          SizedBox(height: AppDimensions.spaceXs(context)),
          Row(
            children: [
              Expanded(
                child: Text(
                  displayText,
                  style: AppTextStyles.bodyMedium(context).copyWith(
                    fontWeight: FontWeight.w500,
                    color: hasNumber
                        ? AppColors.textPrimaryDark
                        : AppColors.textSecondary,
                    fontStyle: hasNumber ? FontStyle.normal : FontStyle.italic,
                  ),
                ),
              ),
              InkWell(
                onTap: () async {
                  final result = await MobileNumberModal.show(
                    context: context,
                    initialValue: mobileNumber,
                  );
                  if (result != null &&
                      result.isNotEmpty &&
                      onMobileNumberUpdated != null) {
                    await onMobileNumberUpdated!(result);
                  }
                },
                borderRadius:
                    BorderRadius.circular(AppDimensions.radius8(context)),
                child: Padding(
                  padding: EdgeInsets.all(AppDimensions.spaceXs(context)),
                  child: Icon(
                    Icons.edit,
                    size: AppDimensions.iconSize16(context),
                    color: AppColors.primaryBlue,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildLogoutButton(BuildContext context) {
    return InkWell(
      onTap: onLogout,
      borderRadius: BorderRadius.only(
        bottomLeft: Radius.circular(AppDimensions.radius8(context)),
        bottomRight: Radius.circular(AppDimensions.radius8(context)),
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: AppDimensions.spaceMd(context),
          vertical: AppDimensions.spaceSm(context),
        ),
        child: Row(
          children: [
            Text(
              'Logout',
              style: AppTextStyles.bodyMedium(context).copyWith(
                color: AppColors.textPrimaryDark,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVersionSection(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(
        vertical: AppDimensions.spaceSm(context),
      ),
      child: Center(
        child: Text(
          'Version ${AppStrings.appVersion}',
          style: AppTextStyles.bodySmall(context).copyWith(
            color: AppColors.textHint,
          ),
        ),
      ),
    );
  }
}
