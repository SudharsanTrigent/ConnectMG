import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';
import 'package:screen_retriever/screen_retriever.dart';
import 'package:window_manager/window_manager.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../core/services/dependency_injection.dart';
import '../../view_models/login_view_model.dart';
import '../../routes/route_names.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();
  final _usernameFocusNode = FocusNode();
  final _passwordFocusNode = FocusNode();
  bool _isObscured = true;
  late final LoginViewModel _viewModel;

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<LoginViewModel>();
    _setupWindow();
  }

  /// Reset window to fixed size and disable maximize (same as initial app state)
  Future<void> _setupWindow() async {
    final display = await screenRetriever.getPrimaryDisplay();
    final screenSize = display.size;
    
    final targetSize = Size(screenSize.width * 0.75, screenSize.height * 0.85);
    
    // Disable maximize
    await windowManager.setMaximizable(false);
    
    // Reset to fixed size if window was maximized
    final isMaximized = await windowManager.isMaximized();
    if (isMaximized) {
      await windowManager.unmaximize();
    }
    
    // Set window size and minimum size
    await windowManager.setSize(targetSize);
    await windowManager.setMinimumSize(targetSize);
    await windowManager.center();
  }

  @override
  void dispose() {
    _usernameController.dispose();
    _passwordController.dispose();
    _usernameFocusNode.dispose();
    _passwordFocusNode.dispose();
    super.dispose();
  }

  // Username validation method
  String? _validateUsername(String? value) {
    if (value == null || value.isEmpty) {
      return 'Please enter your username';
    }
    return null;
  }

  Future<void> _handleLogin() async {
    if (_formKey.currentState!.validate()) {
      final success = await _viewModel.login(
        username: _usernameController.text,
        password: _passwordController.text,
      );

      if (!mounted) return;

      if (success) {
        Navigator.pushReplacementNamed(context, RouteNames.home);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_viewModel.errorMessage ?? 'Login failed'),
            backgroundColor: AppColors.error,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Row(
        children: [
          // Left side - Image and Logo
          Expanded(
            flex: 1,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Image.asset(AppAssets.loginImage, fit: BoxFit.cover),
                Positioned(
                  top: 10,
                  left: 10,
                  child: Image.asset(AppAssets.appIcon, width: 80, height: 80),
                ),
                Positioned.fill(
                  child: Center(
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        return Image.asset(
                          AppAssets.agentsImage,
                          width: constraints.maxWidth * 0.45,
                          fit: BoxFit.contain,
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),
          // Right side - Login Form
          Expanded(
            flex: 1,
            child: Container(
              color: Colors.white,
              padding: AppDimensions.paddingH60V30(context),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 400),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Hey, Welcome',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(
                                color: AppColors.grey,
                                fontSize: AppDimensions.fontSize18(context),
                              ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Login',
                          style: Theme.of(context).textTheme.headlineMedium
                              ?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: AppColors.primary,
                                fontSize: AppDimensions.fontSize32(context),
                              ),
                        ),
                        const SizedBox(height: 48),

                        // Username Field
                        Text(
                          'Username',
                          style: Theme.of(context).textTheme.bodyMedium
                              ?.copyWith(fontWeight: FontWeight.w500),
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          controller: _usernameController,
                          focusNode: _usernameFocusNode,
                          keyboardType: TextInputType.text,
                          textInputAction: TextInputAction.next,
                          decoration: InputDecoration(
                            hintText: 'Enter username',
                            border: const OutlineInputBorder(),
                            prefixIcon: Icon(
                              Icons.person_outline,
                              size: AppDimensions.iconSize18(context),
                            ),
                          ),
                          validator: _validateUsername,
                          onFieldSubmitted: (value) {
                            // Move focus to password field when Enter is pressed
                            _passwordFocusNode.requestFocus();
                          },
                        ),
                        const SizedBox(height: 24),

                        // Password Field
                        Text(
                          'Password',
                          style: Theme.of(context).textTheme.bodyMedium
                              ?.copyWith(fontWeight: FontWeight.w500),
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          controller: _passwordController,
                          focusNode: _passwordFocusNode,
                          obscureText: _isObscured,
                          textInputAction: TextInputAction.done,
                          decoration: InputDecoration(
                            hintText: 'Enter Password',
                            border: const OutlineInputBorder(),
                            prefixIcon: Icon(
                              Icons.lock_outline,
                              size: AppDimensions.iconSize18(context),
                            ),
                            suffixIcon: IconButton(
                              icon: Icon(
                                _isObscured
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                                size: AppDimensions.iconSize20(context),
                              ),
                              onPressed: () {
                                setState(() {
                                  _isObscured = !_isObscured;
                                });
                              },
                            ),
                          ),
                          validator: (value) {
                            if (value == null || value.isEmpty) {
                              return 'Please enter your password';
                            }
                            return null;
                          },
                          onFieldSubmitted: (value) {
                            // Trigger login when Enter is pressed in password field
                            _handleLogin();
                          },
                        ),
                        const SizedBox(height: 32),

                        // Login Button
                        ListenableBuilder(
                          listenable: _viewModel,
                          builder: (context, child) {
                            return SizedBox(
                              height: AppDimensions.height50(context),
                              child: ElevatedButton(
                                onPressed: _viewModel.isLoading
                                    ? null
                                    : _handleLogin,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.primaryBlueDark,
                                  foregroundColor: AppColors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(
                                      AppDimensions.radius8(context),
                                    ),
                                  ),
                                ),
                                child: _viewModel.isLoading
                                    ? const CircularProgressIndicator(
                                        color: AppColors.white,
                                      )
                                    : Text(
                                        'Login',
                                        style: TextStyle(
                                          fontSize: AppDimensions.fontSize16(context),
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
