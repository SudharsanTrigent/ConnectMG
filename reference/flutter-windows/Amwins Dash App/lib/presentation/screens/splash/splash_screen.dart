import 'dart:async';
import 'package:dash/core/constants/app_colors.dart';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../core/services/dependency_injection.dart';
import '../../../../domain/repositories/auth_repository.dart';
import '../../routes/route_names.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _checkAuthAndNavigate();
  }

  Future<void> _checkAuthAndNavigate() async {
    // Show splash for 2 seconds
    await Future.delayed(const Duration(seconds: 2));

    if (!mounted) return;

    // Check if user is authenticated
    final authRepository = getIt<AuthRepository>();
    final isAuthenticated = await authRepository.isAuthenticated();

    print('🚀 SplashScreen: isAuthenticated = $isAuthenticated');

    if (isAuthenticated) {
      // Navigate to Home
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
    } else {
      // Navigate to Login
      Navigator.of(context).pushReplacementNamed(RouteNames.login);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.white,
      body: Center(
        child: LayoutBuilder(
          builder: (context, constraints) {
            return Image.asset(
              AppAssets.appIcon,
              width: constraints.maxWidth * 0.10,
              height: constraints.maxWidth * 0.10,
              fit: BoxFit.contain,
            );
          },
        ),
      ),
    );
  }
}
