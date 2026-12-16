import 'package:flutter/widgets.dart';

import 'app_breakpoints.dart';

class AppDimensions {
  AppDimensions._();

  // --------------------------------------------------------------------------
  // BASE VALUES (DO NOT USE DIRECTLY)
  // --------------------------------------------------------------------------

  // Spacing
  static const double _spaceXs = 4;
  static const double _spaceSm = 8;
  static const double _spaceMd = 16;
  static const double _spaceRg = 20;
  static const double _spaceLg = 24;
  static const double _spaceXl = 32;

  // Radius
  static const double _radiusSm = 6;
  static const double _radiusMd = 10;
  static const double _radiusLg = 14;

  // Heights
  static const double _buttonHeight = 44;
  static const double _inputHeight = 40;

  // Widths
  static const double _width8 = 8;
  static const double _width12 = 12;
  static const double _width16 = 16;
  static const double _width20 = 20;
  static const double _width24 = 24;
  static const double _width28 = 28;
  static const double _width32 = 32;
  static const double _width50 = 50;
  static const double _width60 = 60;
  static const double _width80 = 80;
  static const double _width100 = 100;
  static const double _width150 = 150;
  static const double _width260 = 260;
  static const double _width300 = 300;

  // Heights (fixed)
  static const double _height20 = 20;
  static const double _height24 = 24;
  static const double _height28 = 28;
  static const double _height32 = 32;
  static const double _height38 = 38;
  static const double _height40 = 40;
  static const double _height44 = 44;
  static const double _height50 = 50;
  static const double _height60 = 60;
  static const double _height94 = 94;
  static const double _height110 = 110;

  // Radius (fixed)
  static const double _radius4 = 4;
  static const double _radius6 = 6;
  static const double _radius8 = 8;
  static const double _radius10 = 10;
  static const double _radius12 = 12;
  static const double _radius20 = 20;

  // Font sizes
  static const double _fontSize10 = 10;
  static const double _fontSize11 = 11;
  static const double _fontSize12 = 12;
  static const double _fontSize13 = 13;
  static const double _fontSize14 = 14;
  static const double _fontSize16 = 16;
  static const double _fontSize18 = 18;
  static const double _fontSize22 = 22;
  static const double _fontSize24 = 24;
  static const double _fontSize30 = 30;
  static const double _fontSize32 = 32;
  static const double _fontSize36 = 36;

  // Icon sizes
  static const double _iconSize16 = 16;
  static const double _iconSize18 = 18;
  static const double _iconSize20 = 20;
  static const double _iconSize24 = 24;
  static const double _iconSize36 = 36;
  static const double _iconSize44 = 44;
  static const double _iconSize60 = 60;
  static const double _iconSize70 = 70;
  static const double _iconSize90 = 90;
  static const double _iconSize110 = 110;
  static const double _iconSize120 = 120;

  // --------------------------------------------------------------------------
  // RESPONSIVE GETTERS
  // --------------------------------------------------------------------------

  static double _scale(BuildContext context) {
    return AppBreakpoints.scaleForWidth(MediaQuery.of(context).size.width);
  }

  // Spacing
  static double spaceXs(BuildContext c) => _spaceXs * _scale(c);
  static double spaceSm(BuildContext c) => _spaceSm * _scale(c);
  static double spaceMd(BuildContext c) => _spaceMd * _scale(c);
  static double spaceRg(BuildContext c) => _spaceRg * _scale(c);
  static double spaceLg(BuildContext c) => _spaceLg * _scale(c);
  static double spaceXl(BuildContext c) => _spaceXl * _scale(c);

  // Radius
  static double radiusSm(BuildContext c) => _radiusSm * _scale(c);
  static double radiusMd(BuildContext c) => _radiusMd * _scale(c);
  static double radiusLg(BuildContext c) => _radiusLg * _scale(c);

  // Heights (responsive)
  static double buttonHeight(BuildContext c) => _buttonHeight * _scale(c);
  static double inputHeight(BuildContext c) => _inputHeight * _scale(c);

  // Widths
  static double width8(BuildContext c) => _width8 * _scale(c);
  static double width12(BuildContext c) => _width12 * _scale(c);
  static double width16(BuildContext c) => _width16 * _scale(c);
  static double width20(BuildContext c) => _width20 * _scale(c);
  static double width24(BuildContext c) => _width24 * _scale(c);
  static double width28(BuildContext c) => _width28 * _scale(c);
  static double width32(BuildContext c) => _width32 * _scale(c);
  static double width50(BuildContext c) => _width50 * _scale(c);
  static double width60(BuildContext c) => _width60 * _scale(c);
  static double width80(BuildContext c) => _width80 * _scale(c);
  static double width100(BuildContext c) => _width100 * _scale(c);
  static double width150(BuildContext c) => _width150 * _scale(c);
  static double width260(BuildContext c) => _width260 * _scale(c);
  static double width300(BuildContext c) => _width300 * _scale(c);

  // Heights
  static double height20(BuildContext c) => _height20 * _scale(c);
  static double height24(BuildContext c) => _height24 * _scale(c);
  static double height28(BuildContext c) => _height28 * _scale(c);
  static double height32(BuildContext c) => _height32 * _scale(c);
  static double height38(BuildContext c) => _height38 * _scale(c);
  static double height40(BuildContext c) => _height40 * _scale(c);
  static double height44(BuildContext c) => _height44 * _scale(c);
  static double height50(BuildContext c) => _height50 * _scale(c);
  static double height60(BuildContext c) => _height60 * _scale(c);
  static double height94(BuildContext c) => _height94 * _scale(c);
  static double height110(BuildContext c) => _height110 * _scale(c);

  // Radius
  static double radius4(BuildContext c) => _radius4 * _scale(c);
  static double radius6(BuildContext c) => _radius6 * _scale(c);
  static double radius8(BuildContext c) => _radius8 * _scale(c);
  static double radius10(BuildContext c) => _radius10 * _scale(c);
  static double radius12(BuildContext c) => _radius12 * _scale(c);
  static double radius20(BuildContext c) => _radius20 * _scale(c);

  // Font sizes
  static double fontSize10(BuildContext c) => _fontSize10 * _scale(c);
  static double fontSize11(BuildContext c) => _fontSize11 * _scale(c);
  static double fontSize12(BuildContext c) => _fontSize12 * _scale(c);
  static double fontSize13(BuildContext c) => _fontSize13 * _scale(c);
  static double fontSize14(BuildContext c) => _fontSize14 * _scale(c);
  static double fontSize16(BuildContext c) => _fontSize16 * _scale(c);
  static double fontSize18(BuildContext c) => _fontSize18 * _scale(c);
  static double fontSize22(BuildContext c) => _fontSize22 * _scale(c);
  static double fontSize24(BuildContext c) => _fontSize24 * _scale(c);
  static double fontSize30(BuildContext c) => _fontSize30 * _scale(c);
  static double fontSize32(BuildContext c) => _fontSize32 * _scale(c);
  static double fontSize36(BuildContext c) => _fontSize36 * _scale(c);

  // Icon sizes
  static double iconSize16(BuildContext c) => _iconSize16 * _scale(c);
  static double iconSize18(BuildContext c) => _iconSize18 * _scale(c);
  static double iconSize20(BuildContext c) => _iconSize20 * _scale(c);
  static double iconSize24(BuildContext c) => _iconSize24 * _scale(c);
  static double iconSize36(BuildContext c) => _iconSize36 * _scale(c);
  static double iconSize44(BuildContext c) => _iconSize44 * _scale(c);
  static double iconSize60(BuildContext c) => _iconSize60 * _scale(c);
  static double iconSize70(BuildContext c) => _iconSize70 * _scale(c);
  static double iconSize90(BuildContext c) => _iconSize90 * _scale(c);
  static double iconSize110(BuildContext c) => _iconSize110 * _scale(c);
  static double iconSize120(BuildContext c) => _iconSize120 * _scale(c);
  // Padding
  static EdgeInsets padding4(BuildContext c) =>
      EdgeInsets.all(_spaceXs * _scale(c));
  static EdgeInsets padding6(BuildContext c) =>
      EdgeInsets.all(6 * _scale(c));
  static EdgeInsets padding8(BuildContext c) =>
      EdgeInsets.all(_spaceSm * _scale(c));
  static EdgeInsets padding10(BuildContext c) =>
      EdgeInsets.all(10 * _scale(c));
  static EdgeInsets padding12(BuildContext c) =>
      EdgeInsets.all(12 * _scale(c));
  static EdgeInsets padding16(BuildContext c) =>
      EdgeInsets.all(_spaceMd * _scale(c));
  static EdgeInsets padding20(BuildContext c) =>
      EdgeInsets.all(20 * _scale(c));
  static EdgeInsets padding24(BuildContext c) =>
      EdgeInsets.all(_spaceLg * _scale(c));
  static EdgeInsets padding25(BuildContext c) =>
      EdgeInsets.all(25 * _scale(c));
  static EdgeInsets padding30(BuildContext c) =>
      EdgeInsets.all(30 * _scale(c));

  static EdgeInsets paddingH16(BuildContext c) => EdgeInsets.symmetric(
        horizontal: _spaceMd * _scale(c),
      );
  static EdgeInsets paddingH24(BuildContext c) => EdgeInsets.symmetric(
        horizontal: _spaceLg * _scale(c),
      );
  static EdgeInsets paddingH60(BuildContext c) => EdgeInsets.symmetric(
        horizontal: 60 * _scale(c),
      );

  static EdgeInsets paddingV6(BuildContext c) => EdgeInsets.symmetric(
        vertical: 6 * _scale(c),
      );
  static EdgeInsets paddingV12(BuildContext c) => EdgeInsets.symmetric(
        vertical: 12 * _scale(c),
      );
  static EdgeInsets paddingV14(BuildContext c) => EdgeInsets.symmetric(
        vertical: 14 * _scale(c),
      );
  static EdgeInsets paddingV20(BuildContext c) => EdgeInsets.symmetric(
        vertical: 20 * _scale(c),
      );
  static EdgeInsets paddingV30(BuildContext c) => EdgeInsets.symmetric(
        vertical: 30 * _scale(c),
      );

  static EdgeInsets paddingH16V14(BuildContext c) => EdgeInsets.symmetric(
        horizontal: _spaceMd * _scale(c),
        vertical: 14 * _scale(c),
      );
  static EdgeInsets paddingH16V12(BuildContext c) => EdgeInsets.symmetric(
        horizontal: _spaceMd * _scale(c),
        vertical: 12 * _scale(c),
      );
  static EdgeInsets paddingH24V20(BuildContext c) => EdgeInsets.symmetric(
        horizontal: _spaceLg * _scale(c),
        vertical: 20 * _scale(c),
      );
  static EdgeInsets paddingH60V30(BuildContext c) => EdgeInsets.symmetric(
        horizontal: 60 * _scale(c),
        vertical: 30 * _scale(c),
      );

  // Margin
  static EdgeInsets marginXs(BuildContext c) =>
      EdgeInsets.all(_spaceXs * _scale(c));
  static EdgeInsets marginSm(BuildContext c) =>
      EdgeInsets.all(_spaceSm * _scale(c));
  static EdgeInsets marginMd(BuildContext c) =>
      EdgeInsets.all(_spaceMd * _scale(c));
  static EdgeInsets marginLg(BuildContext c) =>
      EdgeInsets.all(_spaceLg * _scale(c));
  static EdgeInsets marginXl(BuildContext c) =>
      EdgeInsets.all(_spaceXl * _scale(c));
}
