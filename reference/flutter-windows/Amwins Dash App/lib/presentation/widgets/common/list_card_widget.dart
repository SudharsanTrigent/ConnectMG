import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

/// Item data for ListCardWidget with key-value pair and optional icon
class ListCardItem {
  final String key;
  final String value;
  final IconData? icon;

  const ListCardItem({
    required this.key,
    required this.value,
    this.icon,
  });
}

/// List Card Widget
/// A reusable card widget with header (icon + title + optional edit icon) and a list of items
class ListCardWidget extends StatelessWidget {
  final String title;
  final IconData? headerIcon;
  final String? headerIconAsset;
  final List<String> items; // For backward compatibility
  final List<ListCardItem>? structuredItems; // New: key-value pairs with optional icons
  final bool showEditIcon;
  final VoidCallback? onEdit;
  final bool showItemEditIcons;
  final Function(int index)? onItemEdit; // Changed to pass index
  final Function(int index)? onItemEmail; // Optional: shows email icon before edit icon
  final bool editIconOnLeft; // New parameter to control edit icon position
  final String? headerRightValue; // New parameter to show value on right side of header
  final GlobalKey? editIconKey; // Optional key for edit icon (for modal positioning)
  final Function(int index)? getItemEditIconKey; // Optional function to get key for each item's edit icon
  final Function(int index)? getItemIconKey; // Optional function to get key for each item's icon (for modal positioning)
  final double? maxHeight; // Optional max height for content section (null means flexible/expanded)
  final double? headerIconSize; // Optional larger size for header icon (e.g. summary Codes/E&O)
  /// Optional taller height for header icon (when set, icon keeps headerIconSize width).
  final double? headerIconHeight;
  /// When true, image asset is shown without white tint (sticker-style PNG as-is).
  final bool headerIconStickerMode;
  /// When true, asset icon is rendered bolder (double-draw) so outline icons are visible like solid ones.
  final bool headerIconBoldMode;
  /// How the header icon image should fit its box (e.g. [BoxFit.cover] to fill the space).
  final BoxFit? headerIconFit;

  const ListCardWidget({
    super.key,
    required this.title,
    this.headerIcon,
    this.headerIconAsset,
    this.items = const [], // Made optional, default to empty
    this.structuredItems, // New parameter for structured items
    this.showEditIcon = false,
    this.onEdit,
    this.showItemEditIcons = false,
    this.onItemEdit,
    this.onItemEmail,
    this.editIconOnLeft = false, // Default to right for backward compatibility
    this.headerRightValue, // Optional value to display on right side
    this.editIconKey, // Optional key for edit icon
    this.getItemEditIconKey, // Optional function to get key for item edit icons
    this.getItemIconKey, // Optional function to get key for item icons
    this.maxHeight = 125, // Default to 125 for backward compatibility
    this.headerIconSize, // When set, header icon is bigger and bolder
    this.headerIconHeight, // When set, icon height can be larger than width
    this.headerIconStickerMode = false, // When true, PNG shows as sticker (no tint)
    this.headerIconBoldMode = false, // When true, asset icon is drawn bolder for header visibility
    this.headerIconFit, // When set (e.g. BoxFit.cover), icon fills the allocated size
  });

  bool get _hasHeaderIcon => headerIcon != null || headerIconAsset != null;

  Widget _buildHeaderIconWidget(BuildContext context) {
    final size = headerIconSize ?? AppDimensions.iconSize18(context);
    final height = headerIconHeight ?? size;
    if (headerIconAsset != null) {
      final fit = headerIconFit ?? BoxFit.contain;
      Widget buildTintedImage() {
        final img = Image.asset(
          headerIconAsset!,
          width: size,
          height: height,
          fit: fit,
          filterQuality: FilterQuality.high,
          errorBuilder: (_, __, ___) => Icon(
            Icons.image_not_supported,
            size: size,
            color: AppColors.white,
          ),
        );
        if (headerIconStickerMode) return img;
        return ColorFiltered(
          colorFilter: const ColorFilter.mode(
            AppColors.white,
            BlendMode.srcIn,
          ),
          child: img,
        );
      }

      if (headerIconBoldMode && !headerIconStickerMode) {
        // Draw icon twice (subtle scaled back layer) so outline assets look slightly bolder without shrinking
        return SizedBox(
          width: size,
          height: height,
          child: Stack(
            alignment: Alignment.center,
            clipBehavior: Clip.none,
            children: [
              Transform.scale(
                scale: 1.05,
                child: SizedBox(
                  width: size,
                  height: height,
                  child: buildTintedImage(),
                ),
              ),
              buildTintedImage(),
            ],
          ),
        );
      }
      return SizedBox(
        width: size,
        height: height,
        child: buildTintedImage(),
      );
    }
    return Icon(
      headerIcon!,
      size: size,
      color: AppColors.white,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.zero,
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
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: maxHeight == null ? MainAxisSize.max : MainAxisSize.min,
        children: [
          // Header Section – compact height
          Container(
            padding: AppDimensions.padding8(context),
            decoration: BoxDecoration(
              color: AppColors.gradientBlueStart,
              borderRadius: BorderRadius.only(
                topLeft: Radius.circular(AppDimensions.radius12(context)),
                topRight: Radius.circular(AppDimensions.radius12(context)),
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Left side clickable area (when edit icon is on left)
                if (showEditIcon && editIconOnLeft)
                  GestureDetector(
                    onTap: onEdit,
                    behavior: HitTestBehavior.opaque,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                        Icons.edit_square,
                        key: editIconKey,
                        size: AppDimensions.iconSize18(context),
                        color: AppColors.white,
                      ),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                // Header Icon (optional)
                if (_hasHeaderIcon) ...[
                          _buildHeaderIconWidget(context),
                          SizedBox(width: AppDimensions.spaceSm(context)),
                        ],
                      ],
                    ),
                  )
                else if (_hasHeaderIcon)
                  // Header Icon (when no edit icon on left)
                  ...[
                  _buildHeaderIconWidget(context),
                  SizedBox(width: AppDimensions.spaceSm(context)),
                ],
                // Title
                Expanded(
                  child: Text(
                    title,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize16(context),
                      fontWeight: FontWeight.w600,
                      color: AppColors.white,
                    ),
                  ),
                ),
                // Clickable area for entire right side (when edit icon is on right)
                if (showEditIcon && !editIconOnLeft)
                  Expanded(
                    child: GestureDetector(
                      onTap: onEdit,
                      behavior: HitTestBehavior.opaque,
                      child: Container(
                        padding: EdgeInsets.only(
                          left: AppDimensions.spaceSm(context),
                          right: 0,
                        ),
                        alignment: Alignment.centerRight,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            // Header Right Value (optional - for Codes)
                            if (headerRightValue != null) ...[
                              Text(
                                headerRightValue!,
                                style: TextStyle(
                                  fontSize: AppDimensions.fontSize16(context),
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.white,
                                ),
                              ),
                              SizedBox(width: AppDimensions.spaceSm(context)),
                            ],
                            // Edit Icon - positioned at right corner
                            Padding(
                              padding: EdgeInsets.only(
                                right: AppDimensions.spaceXs(context),
                              ),
                              child: Icon(
                                Icons.edit_square,
                                key: editIconKey,
                                size: AppDimensions.iconSize18(context),
                                color: AppColors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  )
                else if (headerRightValue != null)
                  // Header Right Value (when no edit icon)
                  ...[
                    SizedBox(width: AppDimensions.spaceSm(context)),
                    Text(
                      headerRightValue!,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize16(context),
                        fontWeight: FontWeight.w600,
                        color: AppColors.white,
                      ),
                    ),
                  ],
              ],
            ),
          ),
          // List Content Section with max height and scroll
          maxHeight == null
              ? Expanded(
                  child: SingleChildScrollView(
                    child: Padding(
                      padding: AppDimensions.padding10(context),
                      child: _buildContent(context),
                    ),
                  ),
                )
              : ConstrainedBox(
                  constraints: BoxConstraints(
                    maxHeight: maxHeight!,
                  ),
                  child: SingleChildScrollView(
                    child: Padding(
                      padding: showItemEditIcons
                          ? AppDimensions.padding10(context).copyWith(top: 0)
                          : AppDimensions.padding10(context),
                      child: _buildContent(context),
                    ),
                  ),
                ),
        ],
      ),
    );
  }

  Widget _buildContent(BuildContext context) {
    // Use structured items if provided, otherwise fall back to simple items
    if (structuredItems != null && structuredItems!.isNotEmpty) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: structuredItems!.asMap().entries.map((entry) {
          final index = entry.key;
          final item = entry.value;
          final isLast = index == structuredItems!.length - 1;
          
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: EdgeInsets.only(
                  bottom: AppDimensions.spaceSm(context),
                        ),
                child: Row(
                  children: [
                    // Key on the left
                    Text(
                      item.key,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize12(context),
                        color: AppColors.textBlack87,
                      ),
                    ),
                    const Spacer(),
                    // Value and optional icon on the right
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          item.value,
                          style: TextStyle(
                            fontSize: AppDimensions.fontSize12(context),
                            color: AppColors.textBlack87,
                          ),
                        ),
                        if (item.icon != null) ...[
                          SizedBox(width: AppDimensions.spaceXs(context)),
                          Icon(
                            item.icon,
                            key: getItemIconKey != null ? getItemIconKey!(index) : null,
                            size: AppDimensions.iconSize16(context),
                            color: AppColors.textSecondary,
                          ),
                        ],
                      ],
                    ),
                    if (showItemEditIcons && onItemEmail != null)
                      GestureDetector(
                        onTap: () => onItemEmail?.call(index),
                        child: Padding(
                          padding: EdgeInsets.only(right: AppDimensions.spaceXs(context)),
                          child: Icon(
                            Icons.email_outlined,
                            size: AppDimensions.iconSize16(context),
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ),                    if (showItemEditIcons)
                      GestureDetector(
                        key: getItemEditIconKey != null ? getItemEditIconKey!(index) : null,
                        onTap: () => onItemEdit?.call(index),
                        child: Padding(
                          padding: EdgeInsets.only(left: AppDimensions.spaceXs(context)),
                          child: Icon(
                            Icons.edit,
                            size: AppDimensions.iconSize16(context),
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              // Add divider after each item except the last one
              if (!isLast)
                Divider(
                  height: 1,
                  thickness: 1,
                  color: AppColors.border,
                ),
            ],
          );
        }).toList(),
      );
    } else if (items.isNotEmpty) {
      // Backward compatibility: use simple items
      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: items.asMap().entries.map((entry) {
                          final index = entry.key;
                          final item = entry.value;
                          final isLast = index == items.length - 1;
                          
                          // Check if item is "Needs to be Updated!" to apply red color
                          final isNeedsUpdate = item == 'Needs to be Updated!';
                          // Check if item is empty contact slot
                          final isEmptyContact = item == '(Empty)';
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Padding(
                                padding: EdgeInsets.symmetric(
                                  vertical: showItemEditIcons
                                      ? 3
                                      : AppDimensions.spaceSm(context) * 0.75,
                                ),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        item,
                                        style: TextStyle(
                                          fontSize: AppDimensions.fontSize12(context) - (showItemEditIcons ? 0.5 : 0),
                                          color: isNeedsUpdate 
                                              ? AppColors.error 
                                              : isEmptyContact
                                                  ? AppColors.textSecondary
                                                  : AppColors.textBlack87,
                                          fontStyle: isEmptyContact 
                                              ? FontStyle.italic 
                                              : FontStyle.normal,
                                        ),
                                      ),
                                    ),
                                    if (showItemEditIcons && onItemEmail != null)
                                      GestureDetector(
                                        onTap: () => onItemEmail?.call(index),
                                        child: Padding(
                                          padding: EdgeInsets.only(right: AppDimensions.spaceSm(context)),
                                          child: Icon(
                                            Icons.email_outlined,
                                            size: AppDimensions.iconSize16(context) * 1.25,
                                            color: AppColors.textSecondary,
                                          ),
                                        ),
                                      ),                                    if (showItemEditIcons)
                                      GestureDetector(
                                        key: getItemEditIconKey != null ? getItemEditIconKey!(index) : null,
                                        onTap: () => onItemEdit?.call(index),
                                        child: Icon(
                                          Icons.edit,
                                          size: AppDimensions.iconSize16(context) * 1.25,
                                          color: AppColors.textSecondary,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              // Add divider after each item except the last one
                              if (!isLast)
                                Divider(
                                  height: 1,
                                  thickness: 1,
                                  color: AppColors.border,
                                ),
                            ],
                          );
                        }).toList(),
      );
    } else {
      // Empty state
      return Padding(
        padding: EdgeInsets.symmetric(
          vertical: AppDimensions.spaceMd(context),
              ),
        child: Text(
          'No items available',
          style: TextStyle(
            fontSize: AppDimensions.fontSize14(context),
            color: AppColors.textSecondary,
          ),
      ),
    );
    }
  }
}
