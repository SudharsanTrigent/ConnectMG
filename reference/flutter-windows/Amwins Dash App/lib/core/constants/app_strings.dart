/// App-wide string constants
class AppStrings {
  AppStrings._();

  // App
  static const String appName = 'Dash Desktop';
  static const String appVersion = '2.0.6';

  // Auth
  static const String welcomeBack = 'Welcome Back';
  static const String pleaseSignIn = 'Please sign in to continue';
  static const String email = 'Email';
  static const String password = 'Password';
  static const String rememberMe = 'Remember me';
  static const String forgotPassword = 'Forgot Password?';
  static const String signIn = 'Sign In';
  static const String processingLogin = 'Processing Login...';

  // Validation
  static const String emailRequired = 'Please enter your email';
  static const String emailInvalid = 'Please enter a valid email';
  static const String passwordRequired = 'Please enter your password';
  static const String passwordTooShort =
      'Password must be at least 6 characters';

  // Errors
  static const String genericError = 'Something went wrong. Please try again.';
  static const String networkError =
      'Network error. Please check your connection.';

  // Home Screen
  static const String agentsNearMe = 'Agents Near Me';
  static const String recentlyViewed = 'Agents Recently Viewed';

  // Call Plan
  static const String existingCallPlans = 'Upcoming Call Plans';
  static const String noCallPlanCreated = 'No call plan created';
}
