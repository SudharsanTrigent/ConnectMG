/// Environment configuration
enum Environment { development, staging, production }

class EnvironmentConfig {
  static Environment current = Environment.development;

  static String get apiBaseUrl {
    switch (current) {
      case Environment.development:
        return 'https://dev-api.example.com';
      case Environment.staging:
        return 'https://staging-api.example.com';
      case Environment.production:
        return 'https://api.example.com';
    }
  }

  static bool get isProduction => current == Environment.production;
  static bool get isDevelopment => current == Environment.development;
}
