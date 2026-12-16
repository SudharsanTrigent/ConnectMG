
import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';

class KpiCard extends StatelessWidget {
  final IconData? icon;
  final String? iconAsset;
  final double iconScale;
  final String value;
  final String label;
  final List<Color> gradient;

  const KpiCard({
    super.key,
    this.icon,
    this.iconAsset,
    this.iconScale = 1.0,
    required this.value,
    required this.label,
    required this.gradient,
  }) : assert(icon != null || iconAsset != null,
            'Either icon or iconAsset must be provided');

  @override
  Widget build(BuildContext context) {
    final iconSize = AppDimensions.iconSize110(context);
    final watermarkColor = AppColors.white.withValues(alpha: 0.4);

    return Container(
      height: AppDimensions.height110(context),
      padding: AppDimensions.padding20(context),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: gradient,
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.15),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Stack(
        children: [
          // WATERMARK ICON OR IMAGE (fixed size so all tiles match)
          Positioned(
            right: -10,
            top: -10,
            child: SizedBox(
              width: iconSize,
              height: iconSize,
              child: Transform.scale(
                scale: iconScale,
                alignment: Alignment.center,
                child: iconAsset != null
                    ? ColorFiltered(
                        colorFilter: ColorFilter.mode(
                          watermarkColor,
                          BlendMode.srcIn,
                        ),
                        child: Image.asset(
                          iconAsset!,
                          width: iconSize,
                          height: iconSize,
                          fit: BoxFit.contain,
                          errorBuilder: (_, __, ___) => Icon(
                            Icons.image_not_supported,
                            size: iconSize,
                            color: watermarkColor,
                          ),
                        ),
                      )
                    : Icon(
                        icon!,
                        size: iconSize,
                        color: watermarkColor,
                      ),
              ),
            ),
          ),

          // CONTENT
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: TextStyle(
                  color: AppColors.white,
                  fontSize: AppDimensions.fontSize36(context),
                  fontWeight: FontWeight.bold,
                  height: 1.0,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                label,
                style: TextStyle(
                  color: AppColors.white.withValues(alpha: 0.9),
                  fontSize: AppDimensions.fontSize14(context),
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
