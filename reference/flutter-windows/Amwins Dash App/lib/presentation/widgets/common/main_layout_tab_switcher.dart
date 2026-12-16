import 'package:flutter/material.dart';

/// Provides a way for embedded screens (e.g. call plan sub-screens) to switch
/// the main layout tab (Home, Prospects, Call Plan, Summary) without pushing
/// a new full-screen route. When inside MainLayout, use this to keep the
/// header constant and only change the content area.
class MainLayoutTabSwitcher extends InheritedWidget {
  const MainLayoutTabSwitcher({
    super.key,
    required this.switchMainTab,
    required super.child,
  });

  final void Function(int tabIndex) switchMainTab;

  static MainLayoutTabSwitcher? of(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<MainLayoutTabSwitcher>();
  }

  @override
  bool updateShouldNotify(MainLayoutTabSwitcher oldWidget) {
    return switchMainTab != oldWidget.switchMainTab;
  }
}
