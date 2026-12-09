import 'package:flutter/material.dart';

import '../screens/login/login_screen.dart';
import '../screens/main_layout.dart';
import '../screens/notes/notes_screen.dart';
import '../screens/splash/splash_screen.dart';
import 'route_names.dart';

class AppRouter {
  AppRouter._();

  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case RouteNames.splash:
        return MaterialPageRoute(builder: (_) => const SplashScreen());
      case RouteNames.login:
        return MaterialPageRoute(builder: (_) => const LoginScreen());
      case RouteNames.home:
        // Use MainLayout with Home tab (index 0)
        return MaterialPageRoute(builder: (_) => const MainLayout(initialTabIndex: 0));
      case RouteNames.prospects:
        // Use MainLayout with Prospects tab (index 1)
        return MaterialPageRoute(builder: (_) => const MainLayout(initialTabIndex: 1));
      case RouteNames.summary:
        // Use MainLayout with Summary tab (index 3)
        return MaterialPageRoute(builder: (_) => const MainLayout(initialTabIndex: 3));
      case RouteNames.notes:
        return MaterialPageRoute(builder: (_) => const NotesScreen());
      // case RouteNames.summary:
        // Use MainLayout with Summary tab (index 1)
        // return MaterialPageRoute(builder: (_) => const MainLayout(initialTabIndex: 1));
      case RouteNames.callPlan:
        // Use MainLayout with Call Plan tab (index 2). Sub-screens (Build, TableView, Work, Optimise) are reached via nested Navigator inside CallPlanTabContainer.
        return MaterialPageRoute(builder: (_) => const MainLayout(initialTabIndex: 2));

      default:
        return MaterialPageRoute(
          builder: (_) => Scaffold(
            body: Center(child: Text('No route defined for ${settings.name}')),
          ),
        );
    }
  }
}