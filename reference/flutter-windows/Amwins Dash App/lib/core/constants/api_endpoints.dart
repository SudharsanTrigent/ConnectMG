import 'dart:convert';
import '../services/dependency_injection.dart';
import '../services/server_state_service.dart';

/// API endpoint constants
class ApiEndpoints {
  ApiEndpoints._();
  
  /// Get ServerStateService instance
  static ServerStateService get _serverStateService => getIt<ServerStateService>();

  // ============================================================================
  // BASE URLS
  // ============================================================================
  
  /// Main application base URL (TX)
  static const String _baseUrlTX = 'https://osis.amwinsauto.com/osis/webapp';
  
  /// Main application base URL (FL)
  static const String _baseUrlFL = 'https://fl.amwinsauto.com/osis/webapp';
  
  /// Agent summaries base URL (for web view)
  static const String agentSummariesBaseUrlTX = 'https://osis.amwinsauto.com/osis/agent_summaries';
  static const String agentSummariesBaseUrlFL = 'https://fl.amwinsauto.com/osis/agent_summaries';

  /// Google Maps Geocoding API base URL
  static const String googleMapsGeocodeBaseUrl = 'https://maps.googleapis.com/maps/api/geocode';
  
  /// Clickatell SMS API base URL
  static const String clickatellSmsBaseUrl = 'https://api.clickatell.com/rest/message';

  // ============================================================================
  // AUTHENTICATION CREDENTIALS
  // ============================================================================
  
  /// Basic Auth username for Texas
  static const String _basicAuthUsernameTX = 'osis';
  /// Basic Auth password for Texas
  static const String _basicAuthPasswordTX = 'Exc3LjA54b1234';

    /// Basic Auth username for Florida
  static const String _basicAuthUsernameFL = 'osis';
  /// Basic Auth password for Florida
  static const String _basicAuthPasswordFL = 'NDJ0Nmt+SZdQit0v';
  
  /// Get Basic Authentication header value
  /// Constructs "Basic base64(username:password)" header based on current server state
  static String get basicAuth {
    final state = _serverStateService.getCurrentState();
    final username = state == 'FL' ? _basicAuthUsernameFL : _basicAuthUsernameTX;
    final password = state == 'FL' ? _basicAuthPasswordFL : _basicAuthPasswordTX;
    final credentials = '$username:$password';
    final bytes = utf8.encode(credentials);
    final base64Credentials = base64Encode(bytes);
    final authHeader = 'Basic $base64Credentials';
    print('ApiEndpoints: basicAuth - State: $state, Username: $username, Header: $authHeader');
    return authHeader;
  }
  
  /// Get current base URL based on server state
  static String get _currentBaseUrl {
    final state = _serverStateService.getCurrentState();
    final baseUrl = state == 'FL' ? _baseUrlFL : _baseUrlTX;
    print('ApiEndpoints: _currentBaseUrl - State: $state, BaseURL: $baseUrl');
    return baseUrl;
  }
  
  /// Get current agent summaries base URL based on server state
  static String get _currentAgentSummariesBaseUrl {
    final state = _serverStateService.getCurrentState();
    final baseUrl = state == 'FL' ? agentSummariesBaseUrlFL : agentSummariesBaseUrlTX;
    print('ApiEndpoints: _currentAgentSummariesBaseUrl - State: $state, BaseURL: $baseUrl');
    return baseUrl;
  }
  
  /// Get current state (TX or FL)
  static String get currentState => _serverStateService.getCurrentState();

  // ============================================================================
  // AUTH ENDPOINTS
  // ============================================================================
  
  static const String login = '/marketingRep/';
  static const String logout = '/auth/logout';
  static const String refreshToken = '/auth/refresh';
  static const String checkAuthStatus = '/auth/status';
  // static const String changePassword = '/reports/';

  // ============================================================================
  // USER ENDPOINTS
  // ============================================================================
  
  static const String userProfile = '/user/profile';
  static const String updateProfile = '/user/update';

  // ============================================================================
  // AGENT SEARCH ENDPOINTS
  // ============================================================================
  
  /// Agent search endpoint (for name-based and location-based search)
  static const String agentSearch = '/agentSearch/';
  
  /// Agent access endpoint (for agent details and updates)
  static const String agentAccess = '/';

  // ============================================================================
  // CALL PLAN ENDPOINTS
  // ============================================================================
  
  /// Call plan operations (get, create, update visits, check-in, check-out)
  static const String callPlan = '/callPlan/';

  // ============================================================================
  // REPORTS ENDPOINTS
  // ============================================================================
  
  /// Reports endpoint (for agent production, rep stats, etc.)
  static const String reports = '/reports/';

  // ============================================================================
  // EXTERNAL API ENDPOINTS
  // ============================================================================
  
  /// SMS endpoint (Clickatell) - Full URL
  static const String sms = '$clickatellSmsBaseUrl';
  
  /// Google Maps Geocoding endpoint
  static String googleMapsGeocode(String apiKey) => 
      '$googleMapsGeocodeBaseUrl/json?key=$apiKey';

  // ============================================================================
  // WEB VIEW ENDPOINTS
  // ============================================================================
  
  /// Agent summary web view URL
  /// Uses the appropriate base URL (TX or FL) based on current server state
  static String agentSummaryWebView(String agentNumber) {
    final url = '${_currentAgentSummariesBaseUrl}/acid/show/$agentNumber#statistics_tab';
    print('ApiEndpoints: agentSummaryWebView - Agent: $agentNumber, URL: $url');
    return url;
  }

  // ============================================================================
  // HELPER METHODS - Full URLs (dynamically use current server state)
  // ============================================================================
  
  /// Build full URL for agent search
  static String get agentSearchUrl => '$_currentBaseUrl$agentSearch';
  
  /// Build full URL for agent access
  static String get agentAccessUrl => '$_currentBaseUrl$agentAccess';
  
  /// Build full URL for call plan operations
  static String get callPlanUrl {
    final url = '$_currentBaseUrl$callPlan';
    print('ApiEndpoints: callPlanUrl = $url');
    return url;
  }
  
  /// Build full URL for reports
  static String get reportsUrl {
    final url = '$_currentBaseUrl$reports';
    print('ApiEndpoints: reportsUrl = $url');
    return url;
  }
  
  /// Build full URL for marketing rep operations (login)
  static String get marketingRepUrl => '$_currentBaseUrl$login';
  
  /// Build full URL for logout
  static String get logoutUrl => '$_currentBaseUrl$logout';
}
