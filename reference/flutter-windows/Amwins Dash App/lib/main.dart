import 'package:flutter/material.dart';
import 'package:screen_retriever/screen_retriever.dart';
import 'package:window_manager/window_manager.dart';

import 'core/constants/app_strings.dart';
import 'core/services/dependency_injection.dart';
import 'core/services/storage_service.dart';
import 'core/themes/app_theme.dart';
import 'presentation/routes/app_router.dart';
import 'presentation/screens/splash/splash_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await setupDependencyInjection();
  
  // Perform version migration on app startup
  // This clears old data when app version changes
  try {
    final storageService = getIt<StorageService>();
    await storageService.checkAndMigrateVersion(
      AppStrings.appVersion,
      [
        'elevatedNotes',
        'callPlanWorkCheckListVisitedArray',
        'prospectData_files',
        'prospectData_selected',
        'prospectData', // Keep for backward compatibility during migration
        'app_version', // Preserve version key itself
      ],
    );
  } catch (e) {
    print('Main: Error during version migration: $e');
    // Continue app startup even if migration fails
  }

  await windowManager.ensureInitialized();

  final display = await screenRetriever.getPrimaryDisplay();
  final screenSize = display.size;

  final targetSize = Size(screenSize.width * 0.75, screenSize.height * 0.85);

  final windowOptions = WindowOptions(
    size: targetSize,
    minimumSize: targetSize,
    center: true,
    backgroundColor: Colors.transparent,
    skipTaskbar: false,
    titleBarStyle: TitleBarStyle.normal,
  );

  await windowManager.waitUntilReadyToShow(windowOptions, () async {
    await windowManager.show();
    await windowManager.focus();
    await windowManager.setMaximizable(false);
  });

  runApp(const DashApp());
}

class DashApp extends StatelessWidget {
  const DashApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Dash Desktop',
      theme: AppTheme.lightTheme,
      home: const SplashScreen(),
      onGenerateRoute: AppRouter.generateRoute,
      debugShowCheckedModeBanner: false,
    );
  }
}
