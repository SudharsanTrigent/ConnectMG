import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

class CommonTabBar extends StatelessWidget {
  final int selectedIndex;
  final Function(int) onTabSelected;

  const CommonTabBar({
    super.key,
    required this.selectedIndex,
    required this.onTabSelected,
  });

  @override
  Widget build(BuildContext context) {
    final tabs = [
      _TabItem(icon: Icons.home, label: 'HOME'),
      // _TabItem(icon: Icons.people, label: 'My Agents'),
      _TabItem(icon: Icons.business_center, label: 'Prospects'),
      _TabItem(icon: Icons.phone, label: 'Call Plan'),
      _TabItem(icon: Icons.summarize, label: 'Summary'),
    ];

    return Container(
      height: AppDimensions.height60(context),
      decoration: BoxDecoration(
        color: AppColors.white,
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.05),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: List.generate(tabs.length, (index) {
          final tab = tabs[index];
          final isSelected = selectedIndex == index;

          return Expanded(
            child: InkWell(
              onTap: () => onTabSelected(index),
              child: Container(
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      color: isSelected
                          ? AppColors.primary
                          : AppColors.transparent,
                      width: 4,
                    ),
                  ),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      tab.icon,
                      color: isSelected ? AppColors.primary : AppColors.grey,
                      size: AppDimensions.iconSize24(context),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      tab.label,
                      style: TextStyle(
                        color: isSelected
                            ? AppColors.primary
                            : AppColors.grey,
                        fontSize: AppDimensions.fontSize12(context),
                        fontWeight: isSelected
                            ? FontWeight.bold
                            : FontWeight.normal,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
      ),
    );
  }
}

class _TabItem {
  final IconData icon;
  final String label;

  _TabItem({required this.icon, required this.label});
}
