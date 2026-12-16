import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/services/dependency_injection.dart';
import '../../../core/services/storage_service.dart';
import '../../routes/route_names.dart';
import '../../view_models/call_plan_screen_view_model.dart';
import '../../view_models/call_plan_tableview_view_model.dart';
import 'call_plan_screen.dart';
import 'call_plan_screens/call_plan_build_screen.dart';
import 'call_plan_screens/call_plan_tableview_screen.dart';
import 'call_plan_screens/call_plan_work_screen.dart';
// import 'call_plan_nested_nav_route_observer.dart';
import 'call_plan_screens/optimise_routes_screen.dart';

/// Clears persisted table weekday when the user returns to the call plan **list**
/// so a new session defaults to Monday; refine ↔ table within the stack keeps
/// persistence via [CallPlanTableViewModel.persistTableSelectedDay].
class _CallPlanReturnToListObserver extends NavigatorObserver {
  _CallPlanReturnToListObserver(this._storage);

  final StorageService _storage;

  void _onReturnedToListRoute(Route<dynamic>? topRoute) {
    if (topRoute == null) return;
    if (topRoute.settings.name != CallPlanTabContainer.callPlanListRouteName) {
      return;
    }
    unawaited(_storage.remove(CallPlanTableViewModel.selectedDayStorageKey));
    unawaited(getIt<CallPlanScreenViewModel>().loadCallPlans());
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    _onReturnedToListRoute(previousRoute);
  }
}

/// Container for the Call Plan tab that hosts a nested Navigator.
/// Keeps the main header visible and only the content area changes when
/// navigating between Call Plan list, Build, TableView, Work, and Optimise Routes.
class CallPlanTabContainer extends StatefulWidget {
  const CallPlanTabContainer({super.key, this.navigatorKey});

  final GlobalKey<NavigatorState>? navigatorKey;

  /// Nested navigator route name for [CallPlanScreen] (the main list).
  static const String callPlanListRouteName = '/';

  @override
  State<CallPlanTabContainer> createState() => _CallPlanTabContainerState();
}

class _CallPlanTabContainerState extends State<CallPlanTabContainer> {
  static const String _callPlanListRoute = CallPlanTabContainer.callPlanListRouteName;

  late final List<NavigatorObserver> _navigatorObservers = [
    _CallPlanReturnToListObserver(getIt<StorageService>()),
  ];

  @override
  Widget build(BuildContext context) {
    return Navigator(
      key: widget.navigatorKey,
      observers: _navigatorObservers,
      initialRoute: _callPlanListRoute,
      onGenerateRoute: (RouteSettings settings) {
        switch (settings.name) {
          case _callPlanListRoute:
          case null:
            return MaterialPageRoute<void>(
              builder: (_) => const CallPlanScreen(showHeader: false),
              settings: RouteSettings(
                name: _callPlanListRoute,
                arguments: settings.arguments,
              ),
            );
          case RouteNames.callPlanBuild:
            return MaterialPageRoute<void>(
              builder: (_) => const CallPlanBuildScreen(showHeader: false),
              settings: settings,
            );
          case RouteNames.callPlanTableView:
            return MaterialPageRoute<void>(
              builder: (_) => const CallPlanTableViewScreen(showHeader: false),
              settings: settings,
            );
          case RouteNames.callPlanWork:
            return MaterialPageRoute<void>(
              builder: (_) => const CallPlanWorkScreen(showHeader: false),
              settings: settings,
            );
          case RouteNames.optimiseRoutes:
            return MaterialPageRoute<void>(
              builder: (_) => const OptimiseRoutesScreen(showHeader: false),
              settings: settings,
            );
          default:
            return MaterialPageRoute<void>(
              builder: (_) => const CallPlanScreen(showHeader: false),
              settings: RouteSettings(
                name: _callPlanListRoute,
                arguments: settings.arguments,
              ),
            );
        }
      },
    );
  }
}
