import 'dart:async';
import 'dart:convert';
import 'package:dash/core/utils/date_helper.dart';

import '../../core/services/storage_service.dart';
import '../../core/services/call_plan_helper_service.dart';
import '../../core/services/user_data_service.dart';
import '../../core/services/server_state_service.dart';
import '../../core/services/dependency_injection.dart';
import '../../data/data_sources/remote/agent_search_remote_data_source.dart';
import '../../data/data_sources/remote/checkin_remote_data_source.dart';
import '../../data/data_sources/local/agent_access_local_data_source.dart';
import '../../data/data_sources/local/auth_local_data_source.dart';
import '../../core/services/agent_access_service.dart';
// import '../../data/models/agent_access_webapp_response_modal.dart';
import '../../data/models/agent_map_modal.dart';
// import '../../data/repositories/rep_stats_repository_impl.dart';
import '../../data/repositories/agent_production_repository_impl.dart' as agent_prod_repo;
import '../../domain/usecases/get_agent_production_usecase.dart';
import '../../domain/entities/agent_production_entity.dart';
import '../../domain/usecases/get_agent_production_drilldown_usecase.dart';
import '../../domain/entities/agent_production_drilldown_entity.dart';
import '../../presentation/widgets/performance_metrics_drilldown_modal_widget.dart';
import '../../domain/repositories/agent_update_repository.dart';
import '../../core/constants/app_colors.dart';
import 'package:flutter/material.dart';
import '../../presentation/widgets/rater_competitors_modal_widget.dart';
import '../../presentation/widgets/contact_edit_modal_widget.dart';
import 'base_view_model.dart';

/// Summary view model
class SummaryViewModel extends BaseViewModel {
  // Add your summary-specific state variables here
  bool _isInitialized = false;
  bool get isInitialized => _isInitialized;

  final StorageService _storageService;
  final AgentSearchRemoteDataSource _remoteDataSource;
  final AgentAccessLocalDataSource _localDataSource;
  final AgentAccessService _agentAccessService;
  final GetAgentProductionUseCase _agentProductionUseCase;
  final GetAgentProductionDrilldownUseCase? _agentProductionDrilldownUseCase;
  final AgentUpdateRepository _agentUpdateRepository;
  final DateHelper _dateHelper;
  final CheckInRemoteDataSource _checkInRemoteDataSource;
  final CallPlanHelperService _callPlanHelperService;
  final UserDataService _userDataService;
  final AuthLocalDataSource _authLocalDataSource;
  final ServerStateService _serverStateService;

  // Timer for auto check-in (runs every 57 seconds)
  Timer? _autoCheckInTimer;
  
  // Callback for showing errors in modal
  Function(String errorMessage)? onCheckInError;
  
  // Callback for showing success messages in modal
  Function(String message)? onCheckInSuccess;

  static const String _lastPlaceViewedIDKey = 'lastPlaceViewedID';
  static const String _defaultPlaceID = '999999:553f754e657a506396314020';
  static const String _recentlyViewedAgentsFLKey = 'recentlyViewedAgentsFL';
  static const String _recentlyViewedAgentsTXKey = 'recentlyViewedAgentsTX';

  // Competitors and Contacts data for UI
  List<String> _competitors = [];
  List<String> get competitors => _competitors;

  List<String> _contacts = [];
  List<String> get contacts => _contacts;

  // Rater data for UI
  List<String> _rater = [];
  List<String> get rater => _rater;

  // Agent Group Code and Agent Code for UI
  String _agentGroupCode = '';
  String get agentGroupCode => _agentGroupCode;

  String _agentCode = '';
  String get agentCode => _agentCode;

  // Licenses data for UI
  List<String> _licenses = [];
  List<String> get licenses => _licenses;

  // E&O License data for modal
  String _eoLicenseName = 'E & O';
  String _eoLicenseDate = 'Missing!';
  String _eoLicenseLimit = 'Limits: Missing!';
  
  String get eoLicenseName => _eoLicenseName;
  String get eoLicenseDate => _eoLicenseDate;
  String get eoLicenseLimit => _eoLicenseLimit;

  // Agent Info Card data for UI
  String _agentEmail = '';
  bool _isEmailValid = true;
  String get agentEmail => _agentEmail;
  bool get isEmailValid => _isEmailValid;

  String _agentPhone = '';
  String get agentPhone => _agentPhone;

  String _agentPremVol = '';
  bool _isPremVolValid = true;
  String get agentPremVol => _agentPremVol;
  bool get isPremVolValid => _isPremVolValid;

  String _agentStatus = 'Active';
  String get agentStatus => _agentStatus;

  String _agentRep = '';
  String get agentRep => _agentRep;

  String _agentName = '';
  String get agentName => _agentName;

  // Store hours for UI
  String _agentStoreHours = '';
  bool _isStoreHoursValid = true;
  String get agentStoreHours => _agentStoreHours;
  bool get isStoreHoursValid => _isStoreHoursValid;

  // Contract status for UI
  String _agentContractStatus = '';
  bool _isContractStatusValid = true;
  String get agentContractStatus => _agentContractStatus;
  bool get isContractStatusValid => _isContractStatusValid;

  // Last Visit data
  String _lastVisit = 'N/A';
  String _lastVisitColor = 'black'; // 'black', 'green', or 'red'
  String get lastVisit => _lastVisit;
  String get lastVisitColor => _lastVisitColor;
  
  String get agentInitial {
    if (_agentName.isEmpty) return '';
    return _agentName.substring(0, 1).toUpperCase();
  }

  // Latitude and Longitude for map
  double? _agentLatitude;
  double? _agentLongitude;
  double? get agentLatitudeDouble => _agentLatitude;
  double? get agentLongitudeDouble => _agentLongitude;

  // Cached agent map model (updated when data changes)
  AgentMapModel? _cachedAgentMapModel;
  AgentMapModel? get cachedAgentMapModel => _cachedAgentMapModel;

  // Performance Metrics data
  // Monthly
  String _monthlyNewBusinessApp = '0';
  String _monthlyRequests = '0';
  String _monthlyWrittenPremium = '0';
  String _monthlyInforcePolicy = '0';
  String _monthlyLossRatio = '0';
  String _monthlyPenetration = '0';
  String _monthlyNewBusinessAppColor = '';
  String _monthlyRequestsColor = '';
  String _monthlyWrittenPremiumColor = '';
  String _monthlyInforcePolicyColor = '';
  String _monthlyLossRatioColor = '';
  String _monthlyPenetrationColor = '';

  // YTD
  String _ytdNewBusinessApp = '0';
  String _ytdRequests = '0';
  String _ytdWrittenPremium = '0';
  String _ytdInforcePolicy = '0';
  String _ytdLossRatio = '0';
  String _ytdPenetration = '0';
  String _ytdNewBusinessAppColor = '';
  String _ytdRequestsColor = '';
  String _ytdWrittenPremiumColor = '';
  String _ytdInforcePolicyColor = '';
  String _ytdLossRatioColor = '';
  String _ytdPenetrationColor = '';

  // ITD
  String _itdNewBusinessApp = '0';
  String _itdRequests = '0';
  String _itdWrittenPremium = '0';
  String _itdInforcePolicy = '0';
  String _itdLossRatio = '0';
  String _itdPenetration = '0';
  String _itdNewBusinessAppColor = '';
  String _itdRequestsColor = '';
  String _itdWrittenPremiumColor = '';
  String _itdInforcePolicyColor = '';
  String _itdLossRatioColor = '';
  String _itdPenetrationColor = '';

  String _reportDate = '';

  // Getters for performance metrics
  String get monthlyNewBusinessApp => _monthlyNewBusinessApp;
  String get monthlyRequests => _monthlyRequests;
  String get monthlyWrittenPremium => _monthlyWrittenPremium;
  String get monthlyInforcePolicy => _monthlyInforcePolicy;
  String get monthlyLossRatio => _monthlyLossRatio;
  String get monthlyPenetration => _monthlyPenetration;
  String get monthlyNewBusinessAppColor => _monthlyNewBusinessAppColor;
  String get monthlyRequestsColor => _monthlyRequestsColor;
  String get monthlyWrittenPremiumColor => _monthlyWrittenPremiumColor;
  String get monthlyInforcePolicyColor => _monthlyInforcePolicyColor;
  String get monthlyLossRatioColor => _monthlyLossRatioColor;
  String get monthlyPenetrationColor => _monthlyPenetrationColor;

  String get ytdNewBusinessApp => _ytdNewBusinessApp;
  String get ytdRequests => _ytdRequests;
  String get ytdWrittenPremium => _ytdWrittenPremium;
  String get ytdInforcePolicy => _ytdInforcePolicy;
  String get ytdLossRatio => _ytdLossRatio;
  String get ytdPenetration => _ytdPenetration;
  String get ytdNewBusinessAppColor => _ytdNewBusinessAppColor;
  String get ytdRequestsColor => _ytdRequestsColor;
  String get ytdWrittenPremiumColor => _ytdWrittenPremiumColor;
  String get ytdInforcePolicyColor => _ytdInforcePolicyColor;
  String get ytdLossRatioColor => _ytdLossRatioColor;
  String get ytdPenetrationColor => _ytdPenetrationColor;

  String get itdNewBusinessApp => _itdNewBusinessApp;
  String get itdRequests => _itdRequests;
  String get itdWrittenPremium => _itdWrittenPremium;
  String get itdInforcePolicy => _itdInforcePolicy;
  String get itdLossRatio => _itdLossRatio;
  String get itdPenetration => _itdPenetration;
  String get itdNewBusinessAppColor => _itdNewBusinessAppColor;
  String get itdRequestsColor => _itdRequestsColor;
  String get itdWrittenPremiumColor => _itdWrittenPremiumColor;
  String get itdInforcePolicyColor => _itdInforcePolicyColor;
  String get itdLossRatioColor => _itdLossRatioColor;
  String get itdPenetrationColor => _itdPenetrationColor;

  String get reportDate => _reportDate;

  // Raw YTD written premium values used for email merge fields
  double _rawYtdWp = 0;
  double _rawYtdWpDelta = 0;
  bool _hasProductionData = false;

  /// Values for {{merge fields}} in email templates, from loaded Summary data.
  /// Fields that are not available are left empty (shown as placeholders).
  Map<String, String> get emailMergeFields {
    final fields = <String, String>{
      'Agent_First_Name': _agentName,
      'Agency_Name': _agentName,
    };
    if (_hasProductionData) {
      fields['Loss_Ratio'] = '$_ytdLossRatio%';
      fields['YTD_Premium'] = '\$${_formatWrittenPremiumYTD(_rawYtdWp)}';
      // Prior year = YTD premium minus YTD delta (assumed; to be confirmed)
      fields['Prior_Year_Premium'] =
          '\$${_formatWrittenPremiumYTD(_rawYtdWp - _rawYtdWpDelta)}';
    }
    if (_reportDate.length == 6) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      final m = int.tryParse(_reportDate.substring(4));
      if (m != null && m >= 1 && m <= 12) {
        fields['Reporting_Period'] =
            'year to date through ${months[m - 1]} ${_reportDate.substring(0, 4)}';
      }
    }
    return fields;
  }

  SummaryViewModel({
    required StorageService storageService,
    required AgentSearchRemoteDataSource remoteDataSource,
    required AgentAccessLocalDataSource localDataSource,
    required AgentAccessService agentAccessService,
    required GetAgentProductionUseCase agentProductionUseCase,
    required AgentUpdateRepository agentUpdateRepository,
    required DateHelper datehelper,
    required CheckInRemoteDataSource checkInRemoteDataSource,
    required CallPlanHelperService callPlanHelperService,
    required UserDataService userDataService,
    required AuthLocalDataSource authLocalDataSource,
    GetAgentProductionDrilldownUseCase? agentProductionDrilldownUseCase,
  })  : _storageService = storageService,
        _remoteDataSource = remoteDataSource,
        _localDataSource = localDataSource,
        _agentAccessService = agentAccessService,
        _agentProductionUseCase = agentProductionUseCase,
        _agentProductionDrilldownUseCase = agentProductionDrilldownUseCase,
        _agentUpdateRepository = agentUpdateRepository,
        _serverStateService = getIt<ServerStateService>(),
        _dateHelper = datehelper,
        _checkInRemoteDataSource = checkInRemoteDataSource,
        _callPlanHelperService = callPlanHelperService,
        _userDataService = userDataService,
        _authLocalDataSource = authLocalDataSource;

  /// Call this function when the screen loads
  Future<void> onScreenLoad() async {
    try {
      print('SummaryViewModel: onScreenLoad called');
      final currentServerState = _serverStateService.getCurrentState();
      print('SummaryViewModel: Current server state: $currentServerState');
      
      setLoading(true);
      clearError();

      // Note: Server state change handling is now done by AgentAccessService
      // The service automatically clears cache when server state changes

      // Fetch agent access data on first load
      await _fetchAndStoreAgentAccessData();

      // Update agent data and load all sub-methods
      callbackUpdateAgentData();

      // Load agent production data
      await loadAgentProductionData();

      // Call updateUserCheckInStatus to update toggle state and user data on initialization
      // This fetches latest marketing rep status and updates SharedPreferences
      await updateUserCheckInStatus();

      _isInitialized = true;
      setLoading(false);
      notifyListeners();
    } catch (e) {
      print('Error in SummaryViewModel.onScreenLoad: $e');
      setError('Failed to load summary data: $e');
      setLoading(false);
      notifyListeners();
    }
  }

  /// Fetch agent access data from API and cache in AgentAccessService
  /// This method implements caching logic:
  /// - If user clicks summary directly: loads from service cache
  /// - If user clicks agent from home: checks if agent ID changed, only calls API if different
  Future<void> _fetchAndStoreAgentAccessData() async {
    try {
      // Get lastPlaceViewedID from SharedPreferences
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      print('SummaryViewModel: lastPlaceViewedID from SharedPreferences: $lastPlaceViewedID');
      
      // If not present, set default value
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('SummaryViewModel: lastPlaceViewedID not found, setting default value');
        lastPlaceViewedID = _defaultPlaceID;
        await _storageService.saveString(_lastPlaceViewedIDKey, lastPlaceViewedID);
        print('SummaryViewModel: Set default lastPlaceViewedID: $lastPlaceViewedID');
      } else {
        print('SummaryViewModel: Using existing lastPlaceViewedID: $lastPlaceViewedID');
      }

      // Extract agent number (part before the colon, or use the whole value if no colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        // If it's just a number (like "696100"), use it directly
        agentNumber = lastPlaceViewedID.trim();
      }
      
      if (agentNumber.isEmpty) {
        print('SummaryViewModel: Could not extract agent number from lastPlaceViewedID');
        return;
      }

      print('SummaryViewModel: Extracted agent number = $agentNumber');

      // Fetch and cache agent data using service (service handles caching logic)
      print('SummaryViewModel: Fetching agent access data via service...');
      await _agentAccessService.fetchAndCacheAgentData(
        agentNumber: agentNumber,
        forceRefresh: false, // Service will check cache and only call API if needed
      );
      
      // Ensure lastPlaceViewedID is updated (in case it wasn't already)
      // Format: agentNumber:XXXXXX (maintaining the colon format)
      final updatedLastPlaceViewedID = '$agentNumber:XXXXXX';
      if (lastPlaceViewedID != updatedLastPlaceViewedID) {
        await _storageService.saveString(_lastPlaceViewedIDKey, updatedLastPlaceViewedID);
        print('SummaryViewModel: Updated lastPlaceViewedID to: $updatedLastPlaceViewedID');
      }

      // Save to recently viewed agents after data is loaded
      await saveToRecentlyViewedAgentsArray();
    } catch (e) {
      print('SummaryViewModel: Error fetching and storing agent access data: $e');
      // Don't throw error, just log it so the screen can still load
    }
  }

  /// Refresh agent data by calling agentAccess API and updating UI
  /// This method follows the same pattern as Titanium's getAgentInfo function:
  /// - Gets lastPlaceViewedID from storage
  /// - Extracts agent number (part before colon)
  /// - Always calls API (ignoring cache) to get latest data
  /// - Updates service cache with latest data
  /// - Refreshes summary screen UI with latest values
  Future<void> refreshAgentData() async {
    try {
      print('SummaryViewModel: refreshAgentData called');
      setLoading(true);
      clearError();

      // Get lastPlaceViewedID from SharedPreferences
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      print('SummaryViewModel: lastPlaceViewedID from SharedPreferences: $lastPlaceViewedID');

      // Check if first launch (value is "0" or null/empty)
      if (lastPlaceViewedID == null || 
          lastPlaceViewedID.isEmpty || 
          lastPlaceViewedID == '0') {
        print('SummaryViewModel: First Launch. No agent data to refresh.');
        setLoading(false);
        notifyListeners();
        return;
      }

      // Extract agent number (part before the colon, or use the whole value if no colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        // If it's just a number (like "696100"), use it directly
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('SummaryViewModel: Could not extract agent number from lastPlaceViewedID');
        setLoading(false);
        notifyListeners();
        return;
      }

      print('SummaryViewModel: Extracted agent number = $agentNumber');

      // Always call API to get latest data (force refresh)
      print('SummaryViewModel: Refreshing agent access data via service...');
      await _agentAccessService.refreshAgentData(
        agentNumber: agentNumber,
      );

      // Update all agent data and refresh UI
      callbackUpdateAgentData();

      // Reload agent production data
      await loadAgentProductionData();

      setLoading(false);
      notifyListeners();
      print('SummaryViewModel: Agent data refreshed successfully');
    } catch (e) {
      print('SummaryViewModel: Error refreshing agent data: $e');
      setError('Failed to refresh agent data: $e');
      setLoading(false);
      notifyListeners();
    }
  }

  /// Load agent name from AGENT_NAME1
  void loadAgentName() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadAgentName: No data available');
        _agentName = '';
        notifyListeners();
        return;
      }

      _agentName = jsonData['AGENT_NAME1'] as String? ?? '';
      print('👤 Agent Name: $_agentName');
      notifyListeners();
    } catch (e) {
      print('loadAgentName: Error - $e');
      _agentName = '';
      notifyListeners();
    }
  }

  /// Main callback to update all agent data
  void callbackUpdateAgentData() {
    print('\n========== callbackUpdateAgentData() ==========');
    loadAgentName();
    loadEmail();
    loadPhone();
    loadPremVol();
    loadStoreHours();
    loadAgentStatus();
    loadAgentRep();
    loadContractStatus();
    loadGroupCode();
    loadLicenses();
    loadLatLong();
    loadAddr();
    loadMarketingAdvices();
    loadRater();
    loadCompetitors();
    loadContacts();
    loadLastVisit();
    loadAgentProductionData();
    print('===============================================\n');
  }

  /// Validate email address pattern
  bool _validateEmailAddrPattern(String email) {
    if (email.isEmpty) return false;
    // Basic email validation regex pattern
    final emailRegex = RegExp(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$');
    return emailRegex.hasMatch(email);
  }

  /// Load email from AGENT_EMAIL_ADDR
  void loadEmail() {
    print('loadEmail: getting called');
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadEmail: No data available');
        _agentEmail = '';
        _isEmailValid = true;
        notifyListeners();
        return;
      }

      // Get email from AGENT_EMAIL_ADDR (uppercase key from API response)
      final emailValue = jsonData['AGENT_EMAIL_ADDR'] ?? 
                        jsonData['agent_email_addr']; 
      
      _agentEmail = (emailValue?.toString() ?? '').trim();
      _isEmailValid = _validateEmailAddrPattern(_agentEmail);
      
      print('📧 Email by joe: $_agentEmail (${_isEmailValid ? "Valid" : "Invalid"})');
      notifyListeners();
    } catch (e, stackTrace) {
      print('loadEmail: Error - $e');
      print('loadEmail: Stack trace - $stackTrace');
      _agentEmail = '';
      _isEmailValid = true;
      notifyListeners();
    }
  }

  /// Load phone from AGENT_PH_AREA, AGENT_PH_NBR1, AGENT_PH_NBR2
  void loadPhone() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadPhone: No data available');
        _agentPhone = '';
        notifyListeners();
        return;
      }

      final area = jsonData['AGENT_PH_AREA'] as String? ?? '';
      final nbr1 = jsonData['AGENT_PH_NBR1'] as String? ?? '';
      final nbr2 = jsonData['AGENT_PH_NBR2'] as String? ?? '';
      
      _agentPhone = '$area-$nbr1-$nbr2';
      print('📞 Phone: $_agentPhone');
      notifyListeners();
    } catch (e) {
      print('loadPhone: Error - $e');
      _agentPhone = '';
      notifyListeners();
    }
  }

  /// Load premium volume from AGENT_PREM_VOLUME
  void loadPremVol() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadPremVol: No data available');
        _agentPremVol = 'Needs to be Updated!';
        _isPremVolValid = false;
        notifyListeners();
        return;
      }

      final premVolumeStr = jsonData['AGENT_PREM_VOLUME'] as String? ?? '0';
      final premVolume = int.tryParse(premVolumeStr) ?? 0;

      if (premVolume > 0) {
        // Format with commas (matching JS regex pattern)
        _agentPremVol = premVolume.toString().replaceAllMapped(
          RegExp(r'(\d)(?=(\d{3})+(?!\d))'),
          (match) => '${match.group(1)},',
        );
        _isPremVolValid = true;
        print('💰 Avg. NB / Mo: $_agentPremVol');
      } else {
        _agentPremVol = 'Needs to be Updated!';
        _isPremVolValid = false;
        print('💰 Avg. NB / Mo: $_agentPremVol (RED)');
      }
      
      notifyListeners();
    } catch (e) {
      print('loadPremVol: Error - $e');
      _agentPremVol = 'Needs to be Updated!';
      _isPremVolValid = false;
      notifyListeners();
    }
  }

  /// Get raw email value from SharedPreferences (for modal)
  String getRawEmail() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) return '';
      
      final emailValue = jsonData['AGENT_EMAIL_ADDR'] ?? jsonData['agent_email_addr'];
      return (emailValue?.toString() ?? '').trim();
    } catch (e) {
      print('getRawEmail: Error - $e');
      return '';
    }
  }

  /// Get raw phone value from SharedPreferences (for modal)
  String getRawPhone() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) return '';
      
      final area = jsonData['AGENT_PH_AREA'] as String? ?? '';
      final nbr1 = jsonData['AGENT_PH_NBR1'] as String? ?? '';
      final nbr2 = jsonData['AGENT_PH_NBR2'] as String? ?? '';
      
      // Return empty if all parts are empty, otherwise combine them
      if (area.isEmpty && nbr1.isEmpty && nbr2.isEmpty) {
        return '';
      }
      return '$area-$nbr1-$nbr2';
    } catch (e) {
      print('getRawPhone: Error - $e');
      return '';
    }
  }

  /// Get raw premium volume value from SharedPreferences (for modal)
  String getRawPremVol() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) return '';
      
      final premVolumeStr = jsonData['AGENT_PREM_VOLUME'] as String? ?? '';
      // Return empty string if value is empty, 0, or all zeros (like "0000000")
      // if (premVolumeStr.isEmpty || 
      //     premVolumeStr == '0' || 
      //     premVolumeStr.replaceAll('0', '').isEmpty) {
      //   return '';
      // }
      return premVolumeStr;
    } catch (e) {
      print('getRawPremVol: Error - $e');
      return '';
    }
  }

  /// Get individual phone parts from SharedPreferences
  Map<String, String> getRawPhoneParts() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        return {'area': '', 'nbr1': '', 'nbr2': ''};
      }
      
      return {
        'area': (jsonData['AGENT_PH_AREA'] as String? ?? '').trim(),
        'nbr1': (jsonData['AGENT_PH_NBR1'] as String? ?? '').trim(),
        'nbr2': (jsonData['AGENT_PH_NBR2'] as String? ?? '').trim(),
      };
    } catch (e) {
      print('getRawPhoneParts: Error - $e');
      return {'area': '', 'nbr1': '', 'nbr2': ''};
    }
  }

  /// Smart update agent info - only sends changed fields
  /// Compares new values with current values in SharedPreferences
  /// For phone: if any part changes, sends all three parts
  /// For hours: converts 12-hour format to API format and only sends changed days
  Future<bool> updateAgentInfo({
    String? email,
    String? phone, // Format: "area-nbr1-nbr2"
    String? premVolume,
    Map<String, Map<String, String>>? hours, // Format: {'Mon-Fri': {'open': '08:30 AM', 'close': '10:45 PM'}, ...}
  }) async {
    try {
      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('updateAgentInfo: lastPlaceViewedID not found');
        return false;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('updateAgentInfo: Could not extract agent number');
        return false;
      }

      // Get current values from SharedPreferences
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('updateAgentInfo: No data available in SharedPreferences');
        return false;
      }

      final currentEmail = (jsonData['AGENT_EMAIL_ADDR'] ?? jsonData['agent_email_addr'] as String? ?? '').trim();
      final currentPhoneArea = (jsonData['AGENT_PH_AREA'] as String? ?? '').trim();
      final currentPhoneNbr1 = (jsonData['AGENT_PH_NBR1'] as String? ?? '').trim();
      final currentPhoneNbr2 = (jsonData['AGENT_PH_NBR2'] as String? ?? '').trim();
      final currentPremVolume = (jsonData['AGENT_PREM_VOLUME'] as String? ?? '').trim();

      // Determine which fields have changed
      String? emailToUpdate;
      String? phoneAreaToUpdate;
      String? phoneNbr1ToUpdate;
      String? phoneNbr2ToUpdate;
      String? premVolumeToUpdate;

      // Check email
      if (email != null && email.trim() != currentEmail) {
        emailToUpdate = email.trim();
        print('updateAgentInfo: Email changed from "$currentEmail" to "$emailToUpdate"');
      }

      // Check phone - parse the phone string and compare each part
      if (phone != null) {
        // Parse phone string (format: "area-nbr1-nbr2")
        final phoneParts = phone.split('-');
        final newArea = phoneParts.length > 0 ? phoneParts[0].trim() : '';
        final newNbr1 = phoneParts.length > 1 ? phoneParts[1].trim() : '';
        final newNbr2 = phoneParts.length > 2 ? phoneParts[2].trim() : '';

        // Check if any phone part has changed
        final areaChanged = newArea != currentPhoneArea;
        final nbr1Changed = newNbr1 != currentPhoneNbr1;
        final nbr2Changed = newNbr2 != currentPhoneNbr2;

        if (areaChanged || nbr1Changed || nbr2Changed) {
          // If any part changed, send all three
          phoneAreaToUpdate = newArea;
          phoneNbr1ToUpdate = newNbr1;
          phoneNbr2ToUpdate = newNbr2;
          print('updateAgentInfo: Phone changed - Area: "$currentPhoneArea" -> "$phoneAreaToUpdate", Nbr1: "$currentPhoneNbr1" -> "$phoneNbr1ToUpdate", Nbr2: "$currentPhoneNbr2" -> "$phoneNbr2ToUpdate"');
        }
      }

      // Check premium volume
      if (premVolume != null && premVolume.trim().isNotEmpty) {
        // Remove commas and any non-numeric characters for comparison
        final newPremVol = premVolume.replaceAll(RegExp(r'[^0-9]'), '').trim();
        final currentPremVol = currentPremVolume.replaceAll(RegExp(r'[^0-9]'), '').trim();
        
        if (newPremVol != currentPremVol) {
          // Format premium volume with leading zeros (12 digits)
          // If empty or invalid, use "0" padded to 12 digits
          final numericValue = newPremVol.isEmpty ? '0' : newPremVol;
          premVolumeToUpdate = numericValue.padLeft(12, '0');
          print('updateAgentInfo: Premium volume changed from "$currentPremVolume" to "$premVolumeToUpdate"');
        }
      }

      // Check hours - convert and compare
      Map<String, String>? hoursToUpdate;
      if (hours != null) {
        hoursToUpdate = _processHoursUpdate(hours, jsonData);
      }

      // If nothing changed, return early
      if (emailToUpdate == null && 
          phoneAreaToUpdate == null && 
          phoneNbr1ToUpdate == null && 
          phoneNbr2ToUpdate == null && 
          premVolumeToUpdate == null &&
          hoursToUpdate == null) {
        print('updateAgentInfo: No changes detected');
        return true; // Return true since there's nothing to update
      }

      // Call repository to update with only changed fields
      final result = await _agentUpdateRepository.updateAgentInfo(
        agentNumber: agentNumber,
        email: emailToUpdate,
        phoneArea: phoneAreaToUpdate,
        phoneNbr1: phoneNbr1ToUpdate,
        phoneNbr2: phoneNbr2ToUpdate,
        premVolume: premVolumeToUpdate,
        hours: hoursToUpdate,
      );

      return result.fold(
        (failure) {
          print('updateAgentInfo: Failed - ${failure.message}');
          return false;
        },
        (_) {
          print('updateAgentInfo: Success - Refreshing data...');
          // Refresh agent data after successful update (fire and forget)
          refreshAgentData();
          return true;
        },
      );
    } catch (e) {
      print('updateAgentInfo: Error - $e');
      return false;
    }
  }

  /// Convert 12-hour format time string to API format
  /// Input: "08:30 AM" or "5:00 PM"
  /// Output: "9300000" (HHMM × 10000, e.g., 9:30 AM = 930 × 10000 = 9300000)
  /// Returns "0" if time is empty or invalid
  String _convertTimeToApiFormat(String? timeStr) {
    if (timeStr == null || timeStr.trim().isEmpty) {
      return '0';
    }

    try {
      // Parse time string like "08:30 AM" or "5:00 PM"
      final trimmed = timeStr.trim();
      final parts = trimmed.split(' ');
      if (parts.length < 2) {
        return '0';
      }

      final timePart = parts[0]; // "08:30" or "5:00"
      final amPm = parts[1].toUpperCase(); // "AM" or "PM"

      final timeParts = timePart.split(':');
      if (timeParts.length < 2) {
        return '0';
      }

      int hour = int.tryParse(timeParts[0]) ?? 0;
      int minute = int.tryParse(timeParts[1]) ?? 0;

      // Convert to 24-hour format
      if (amPm == 'PM' && hour != 12) {
        hour += 12;
      } else if (amPm == 'AM' && hour == 12) {
        hour = 0;
      }

      // Convert to HHMM format (e.g., 9:30 = 930, 17:00 = 1700)
      final hhmm = (hour * 100) + minute;

      // Multiply by 10000 to get API format (e.g., 930 × 10000 = 9300000)
      final apiValue = hhmm * 10000;

      return apiValue.toString();
    } catch (e) {
      print('_convertTimeToApiFormat: Error converting "$timeStr" - $e');
      return '0';
    }
  }

  /// Process hours update - converts times and compares with current values
  /// Returns map of changed hours fields, or null if nothing changed
  Map<String, String>? _processHoursUpdate(
    Map<String, Map<String, String>> newHours,
    Map<String, dynamic> currentData,
  ) {
    final changedHours = <String, String>{};

    // Get current hours from SharedPreferences
    final currentMonOpen = (currentData['AGENT_MON_OPEN_TIME'] as String? ?? '').trim();
    final currentMonClose = (currentData['AGENT_MON_CLOSE_TIME'] as String? ?? '').trim();
    final currentSatOpen = (currentData['AGENT_SAT_OPEN_TIME'] as String? ?? '').trim();
    final currentSatClose = (currentData['AGENT_SAT_CLOSE_TIME'] as String? ?? '').trim();
    final currentSunOpen = (currentData['AGENT_SUN_OPEN_TIME'] as String? ?? '').trim();
    final currentSunClose = (currentData['AGENT_SUN_CLOSE_TIME'] as String? ?? '').trim();

    // Process Mon-Fri hours (same for all weekdays)
    final monFriHours = newHours['Mon-Fri'];
    if (monFriHours != null) {
      final monFriOpen = monFriHours['open']?.trim() ?? '';
      final monFriClose = monFriHours['close']?.trim() ?? '';
      
      // Check if checkbox is enabled (has time values)
      final isMonFriEnabled = monFriOpen.isNotEmpty && monFriClose.isNotEmpty;
      
      String monFriOpenApi;
      String monFriCloseApi;
      
      if (isMonFriEnabled) {
        monFriOpenApi = _convertTimeToApiFormat(monFriOpen);
        monFriCloseApi = _convertTimeToApiFormat(monFriClose);
      } else {
        // Checkbox unchecked - send "0"
        monFriOpenApi = '0';
        monFriCloseApi = '0';
      }

      // Compare with current values - only add if changed
      if (monFriOpenApi != currentMonOpen || monFriCloseApi != currentMonClose) {
        // Mon-Fri uses same values for all weekdays
        changedHours['agent_mon_open_time'] = monFriOpenApi;
        changedHours['agent_mon_close_time'] = monFriCloseApi;
        changedHours['agent_tues_open_time'] = monFriOpenApi;
        changedHours['agent_tues_close_time'] = monFriCloseApi;
        changedHours['agent_wed_open_time'] = monFriOpenApi;
        changedHours['agent_wed_close_time'] = monFriCloseApi;
        changedHours['agent_thur_open_time'] = monFriOpenApi;
        changedHours['agent_thur_close_time'] = monFriCloseApi;
        changedHours['agent_fri_open_time'] = monFriOpenApi;
        changedHours['agent_fri_close_time'] = monFriCloseApi;
        
        print('updateAgentInfo: Mon-Fri hours changed - Open: "$currentMonOpen" -> "$monFriOpenApi", Close: "$currentMonClose" -> "$monFriCloseApi"');
      }
    }

    // Process Sat hours
    final satHours = newHours['Sat'];
    if (satHours != null) {
      final satOpen = satHours['open']?.trim() ?? '';
      final satClose = satHours['close']?.trim() ?? '';
      
      // Check if checkbox is enabled (has time values)
      final isSatEnabled = satOpen.isNotEmpty && satClose.isNotEmpty;
      
      String satOpenApi;
      String satCloseApi;
      
      if (isSatEnabled) {
        satOpenApi = _convertTimeToApiFormat(satOpen);
        satCloseApi = _convertTimeToApiFormat(satClose);
      } else {
        // Checkbox unchecked - send "0"
        satOpenApi = '0';
        satCloseApi = '0';
      }

      // Compare with current values - only add if changed
      if (satOpenApi != currentSatOpen || satCloseApi != currentSatClose) {
        changedHours['agent_sat_open_time'] = satOpenApi;
        changedHours['agent_sat_close_time'] = satCloseApi;
        print('updateAgentInfo: Sat hours changed - Open: "$currentSatOpen" -> "$satOpenApi", Close: "$currentSatClose" -> "$satCloseApi"');
      }
    }

    // Process Sun hours
    final sunHours = newHours['Sun'];
    if (sunHours != null) {
      final sunOpen = sunHours['open']?.trim() ?? '';
      final sunClose = sunHours['close']?.trim() ?? '';
      
      // Check if checkbox is enabled (has time values)
      final isSunEnabled = sunOpen.isNotEmpty && sunClose.isNotEmpty;
      
      String sunOpenApi;
      String sunCloseApi;
      
      if (isSunEnabled) {
        sunOpenApi = _convertTimeToApiFormat(sunOpen);
        sunCloseApi = _convertTimeToApiFormat(sunClose);
      } else {
        // Checkbox unchecked - send "0"
        sunOpenApi = '0';
        sunCloseApi = '0';
      }

      // Compare with current values - only add if changed
      if (sunOpenApi != currentSunOpen || sunCloseApi != currentSunClose) {
        changedHours['agent_sun_open_time'] = sunOpenApi;
        changedHours['agent_sun_close_time'] = sunCloseApi;
        print('updateAgentInfo: Sun hours changed - Open: "$currentSunOpen" -> "$sunOpenApi", Close: "$currentSunClose" -> "$sunCloseApi"');
      }
    }

    // Return null if nothing changed, otherwise return the map
    return changedHours.isEmpty ? null : changedHours;
  }

  /// Get raw hours data from SharedPreferences (for modal)
  /// Returns a map with day keys and time values in format 'HH:MM AM/PM'
  Map<String, Map<String, String>> getRawHours() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        return {
          'Mon-Fri': {'open': '', 'close': ''},
          'Sat': {'open': '', 'close': ''},
          'Sun': {'open': '', 'close': ''},
        };
      }

      // Helper functions to extract hours and minutes
      int getHours(String? timeStr) {
        if (timeStr == null || timeStr.length < 2) return 0;
        return int.tryParse(timeStr.substring(0, 2)) ?? 0;
      }

      int getMins(String? timeStr) {
        if (timeStr == null || timeStr.length < 4) return 0;
        return int.tryParse(timeStr.substring(2, 4)) ?? 0;
      }

      // Helper to format time to 'HH:MM AM/PM'
      String formatTimeForModal(int hour, int minute) {
        if (hour == 0 && minute == 0) return '';
        
        final displayHour = hour > 12 ? hour - 12 : (hour == 0 ? 12 : hour);
        final displayMin = minute.toString().padLeft(2, '0');
        final amPm = hour >= 12 ? 'PM' : 'AM';
        return '$displayHour:$displayMin $amPm';
      }

      final hours = <String, Map<String, String>>{};

      // Mon-Fri hours
      final monOpenTime = jsonData['AGENT_MON_OPEN_TIME'] as String?;
      final monCloseTime = jsonData['AGENT_MON_CLOSE_TIME'] as String?;
      if (monOpenTime != null && monCloseTime != null && 
          monOpenTime != '99999999' && monOpenTime != '00000000' &&
          monCloseTime != '99999999' && monCloseTime != '00000000') {
        final openHr = getHours(monOpenTime);
        final openMin = getMins(monOpenTime);
        final closeHr = getHours(monCloseTime);
        final closeMin = getMins(monCloseTime);
        hours['Mon-Fri'] = {
          'open': formatTimeForModal(openHr, openMin),
          'close': formatTimeForModal(closeHr, closeMin),
        };
      } else {
        hours['Mon-Fri'] = {'open': '', 'close': ''};
      }

      // Sat hours
      final satOpenTime = jsonData['AGENT_SAT_OPEN_TIME'] as String?;
      final satCloseTime = jsonData['AGENT_SAT_CLOSE_TIME'] as String?;
      if (satOpenTime != null && satCloseTime != null &&
          satOpenTime != '99999999' && satOpenTime != '00000000' &&
          satCloseTime != '99999999' && satCloseTime != '00000000') {
        final openHr = getHours(satOpenTime);
        final openMin = getMins(satOpenTime);
        final closeHr = getHours(satCloseTime);
        final closeMin = getMins(satCloseTime);
        hours['Sat'] = {
          'open': formatTimeForModal(openHr, openMin),
          'close': formatTimeForModal(closeHr, closeMin),
        };
      } else {
        hours['Sat'] = {'open': '', 'close': ''};
      }

      // Sun hours
      final sunOpenTime = jsonData['AGENT_SUN_OPEN_TIME'] as String?;
      final sunCloseTime = jsonData['AGENT_SUN_CLOSE_TIME'] as String?;
      if (sunOpenTime != null && sunCloseTime != null &&
          sunOpenTime != '99999999' && sunOpenTime != '00000000' &&
          sunCloseTime != '99999999' && sunCloseTime != '00000000') {
        final openHr = getHours(sunOpenTime);
        final openMin = getMins(sunOpenTime);
        final closeHr = getHours(sunCloseTime);
        final closeMin = getMins(sunCloseTime);
        hours['Sun'] = {
          'open': formatTimeForModal(openHr, openMin),
          'close': formatTimeForModal(closeHr, closeMin),
        };
      } else {
        hours['Sun'] = {'open': '', 'close': ''};
      }

      return hours;
    } catch (e) {
      print('getRawHours: Error - $e');
      return {
        'Mon-Fri': {'open': '', 'close': ''},
        'Sat': {'open': '', 'close': ''},
        'Sun': {'open': '', 'close': ''},
      };
    }
  }

  /// Format time helper function (matching JS formatTime)
  String _formatTime(int hour, int minute) {
    // Convert to 12-hour format
    final displayHour = hour > 12 ? hour - 12 : (hour == 0 ? 12 : hour);
    final displayMin = minute == 0 ? '00' : minute.toString().padLeft(2, '0');
    return '$displayHour:$displayMin';
  }

  /// Load store hours from AGENT_MON_OPEN_TIME, AGENT_MON_CLOSE_TIME, etc.
  void loadStoreHours() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadStoreHours: No data available');
        _agentStoreHours = 'Needs to be Updated!';
        _isStoreHoursValid = false;
        notifyListeners();
        return;
      }

      String hoursVar = '';

      // Helper functions to extract hours and minutes (matching JS getHours/getMins)
      int getHours(String? timeStr) {
        if (timeStr == null || timeStr.length < 2) return 0;
        return int.tryParse(timeStr.substring(0, 2)) ?? 0;
      }

      int getMins(String? timeStr) {
        if (timeStr == null || timeStr.length < 4) return 0;
        return int.tryParse(timeStr.substring(2, 4)) ?? 0;
      }

      // Check if Mon-Fri hours exist (matching JS hasOwnProperty check)
      final monOpenTime = jsonData['AGENT_MON_OPEN_TIME'] as String?;
      final monCloseTime = jsonData['AGENT_MON_CLOSE_TIME'] as String?;

      if (monOpenTime != null && monCloseTime != null) {
        // Mon-Fri hours
        if (monOpenTime == '99999999') {
          hoursVar += 'Mon-Fri: Closed';
        } else if (monOpenTime == '00000000') {
          hoursVar += 'Mon-Fri: NIL';
        } else {
          final monFriOpenHr = getHours(monOpenTime);
          final monFriOpenMin = getMins(monOpenTime);
          final monFriCloseHr = getHours(monCloseTime);
          final monFriCloseMin = getMins(monCloseTime);

          hoursVar += 'Mon-Fri: ';
          hoursVar += _formatTime(monFriOpenHr, monFriOpenMin);
          hoursVar += '-';
          hoursVar += _formatTime(monFriCloseHr, monFriCloseMin);
      }

      // Sat hours
      final satOpenTime = jsonData['AGENT_SAT_OPEN_TIME'] as String?;
      final satCloseTime = jsonData['AGENT_SAT_CLOSE_TIME'] as String?;

      if (satOpenTime != null && satCloseTime != null) {
        if (satOpenTime == '99999999') {
          hoursVar += '\nSat: Closed';
        } else if (satOpenTime == '00000000') {
          hoursVar += '\nSat: NIL';
        } else {
            final satOpenHr = getHours(satOpenTime);
            final satOpenMin = getMins(satOpenTime);
            final satCloseHr = getHours(satCloseTime);
            final satCloseMin = getMins(satCloseTime);

          hoursVar += '\nSat: ';
            hoursVar += _formatTime(satOpenHr, satOpenMin);
          hoursVar += '-';
            hoursVar += _formatTime(satCloseHr, satCloseMin);
        }
      } else {
        hoursVar += '\nSat: Closed';
      }

      // Sun hours
      final sunOpenTime = jsonData['AGENT_SUN_OPEN_TIME'] as String?;
      final sunCloseTime = jsonData['AGENT_SUN_CLOSE_TIME'] as String?;

      if (sunOpenTime != null && sunCloseTime != null) {
        if (sunOpenTime == '99999999') {
          hoursVar += '   Sun: Closed';
        } else if (sunOpenTime == '00000000') {
          hoursVar += '   Sun: NIL';
        } else {
            final sunOpenHr = getHours(sunOpenTime);
            final sunOpenMin = getMins(sunOpenTime);
            final sunCloseHr = getHours(sunCloseTime);
            final sunCloseMin = getMins(sunCloseTime);

          hoursVar += '   Sun: ';
            hoursVar += _formatTime(sunOpenHr, sunOpenMin);
          hoursVar += '-';
            hoursVar += _formatTime(sunCloseHr, sunCloseMin);
        }
      } else {
        hoursVar += '   Sun: Closed';
      }
      } else {
        // No Mon-Fri hours available
        hoursVar = 'Needs to be Updated!';
        _agentStoreHours = hoursVar;
        _isStoreHoursValid = false;
        print('🕐 Hours: $hoursVar (RED)');
        notifyListeners();
        return;
      }

      // Check if hours are valid
      if (hoursVar.isEmpty || hoursVar == 'Needs to be Updated!') {
        hoursVar = 'Needs to be Updated!';
        _isStoreHoursValid = false;
        print('🕐 Hours: $hoursVar (RED)');
      } else {
        _isStoreHoursValid = true;
        print('🕐 Hours: $hoursVar');
      }

      _agentStoreHours = hoursVar;
      notifyListeners();
    } catch (e) {
      print('loadStoreHours: Error - $e');
      _agentStoreHours = 'Needs to be Updated!';
      _isStoreHoursValid = false;
      notifyListeners();
    }
  }

  /// Load agent status from AGENT_STATUS and AGENT_SUSP_CODE
  void loadAgentStatus() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadAgentStatus: No data available');
        _agentStatus = 'Active';
        notifyListeners();
        return;
      }

      final status = jsonData['AGENT_STATUS'] as String? ?? '';
      final suspCode = jsonData['AGENT_SUSP_CODE'] as String? ?? '';

      if (status == 'A') {
        if (suspCode == 'Y') {
          _agentStatus = 'Suspended';
        } else {
          _agentStatus = 'Active';
        }
      } else if (status == 'C') {
        _agentStatus = 'Cancelled';
      } else {
        _agentStatus = 'Active'; // Default
      }

      print('✅ Status: $_agentStatus');
      notifyListeners();
    } catch (e) {
      print('loadAgentStatus: Error - $e');
      _agentStatus = 'Active';
      notifyListeners();
    }
  }

  /// Load agent rep from marketing_rep
  void loadAgentRep() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadAgentRep: No data available');
        _agentRep = '';
        notifyListeners();
        return;
      }

      _agentRep = jsonData['marketing_rep'] as String? ?? '';
      print('👤 Rep: $_agentRep');
      notifyListeners();
    } catch (e) {
      print('loadAgentRep: Error - $e');
      _agentRep = '';
      notifyListeners();
    }
  }

  /// Load contract status from AGENT_UW_GRADE
  /// 000 = signifies we do NOT have an agreement on file
  /// 001 = signifies we DO have an agreement on file
  void loadContractStatus() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadContractStatus: No data available');
        _agentContractStatus = 'NO';
        _isContractStatusValid = false;
        notifyListeners();
        return;
      }

      final uwGrade = jsonData['AGENT_UW_GRADE'] as String? ?? '';

      if (uwGrade == '001') {
        _agentContractStatus = 'Yes';
        _isContractStatusValid = true;
        print('📄 Contract: Yes (White)');
      } else if (uwGrade == '000') {
        _agentContractStatus = 'NO';
        _isContractStatusValid = false;
        print('📄 Contract: NO (Red)');
      } else {
        _agentContractStatus = 'NO';
        _isContractStatusValid = false;
        print('📄 Contract: NO (Red - Unknown grade: $uwGrade)');
      }

      notifyListeners();
    } catch (e) {
      print('loadContractStatus: Error - $e');
      _agentContractStatus = 'NO';
      _isContractStatusValid = false;
      notifyListeners();
    }
  }

  /// Load group code from AGENT_AGENCY_CODE and AGENT_NUMBER
  void loadGroupCode() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadGroupCode: No data available');
        _agentGroupCode = '';
        _agentCode = '';
        notifyListeners();
        return;
      }

      _agentGroupCode = jsonData['AGENT_AGENCY_CODE'] as String? ?? '';
      _agentCode = jsonData['AGENT_NUMBER'] as String? ?? '';
      
      print('🏢 Group Code: $_agentGroupCode');
      print('🔢 Agent Code: $_agentCode');
      
      notifyListeners();
    } catch (e) {
      print('loadGroupCode: Error - $e');
      _agentGroupCode = '';
      _agentCode = '';
      notifyListeners();
    }
  }

  /// Format date from YYYYMMDD format to short format (MM/DD/YYYY)
  String _formatDateShort(String? dateStr) {
    if (dateStr == null || dateStr.isEmpty || dateStr == '00000000' || dateStr == '99999999') {
      return '999999';
    }
    
    try {
      if (dateStr.length == 8) {
        final year = dateStr.substring(0, 4);
        final month = dateStr.substring(4, 6);
        final day = dateStr.substring(6, 8);
        return '$month/$day/$year';
      }
    } catch (e) {
      print('_formatDateShort: Error formatting date $dateStr - $e');
    }
    return '999999';
  }

  /// Check if Marketing Rep is Physically Onsite @ Agent (using GPS) && that the Rep is looking at that Agents record in DASH
  /// Equivalent to Alloy.Globals.isRepOnsiteAndViewingAgentRecord()
  bool _isRepOnsiteAndViewingAgentRecord() {
    try {
      // Get userAboutMe from SharedPreferences (user_data)
      final userDataString = _storageService.getString('user_data');
      if (userDataString == null || userDataString.isEmpty) {
        print('_isRepOnsiteAndViewingAgentRecord: No user data found');
        return false;
      }

      final userDataJson = jsonDecode(userDataString) as Map<String, dynamic>;
      final currentCheckedInAgent = userDataJson['current_checked_in_agent'] as String?;

      // Get current Agent OSIS Number from lastPlaceViewedID
      final lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('_isRepOnsiteAndViewingAgentRecord: No lastPlaceViewedID found');
        return false;
      }

      // Extract agent number (part before the colon)
      String currentAgentOSISNum;
      if (lastPlaceViewedID.contains(':')) {
        currentAgentOSISNum = lastPlaceViewedID.split(':').first;
      } else {
        currentAgentOSISNum = lastPlaceViewedID.trim();
      }

      if (currentCheckedInAgent == currentAgentOSISNum) {
        print('_isRepOnsiteAndViewingAgentRecord: Rep is onsite at agent $currentAgentOSISNum');
        return true;
      } else {
        print('_isRepOnsiteAndViewingAgentRecord: Rep is NOT onsite (checked in: $currentCheckedInAgent, viewing: $currentAgentOSISNum)');
        return false;
      }
    } catch (e) {
      print('_isRepOnsiteAndViewingAgentRecord: Error - $e');
      return false;
    }
  }

  /// Load last visit date and update UI based on check-in status
  /// Equivalent to updateCheckInInfo() function in Titanium app
  void loadLastVisit() {
    try {
      print('loadLastVisit: Getting called');
      
      // Reset colors to default (black) - matching Titanium's White1 reset
      _lastVisitColor = 'black';
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadLastVisit: No agent data available');
        _lastVisit = 'N/A';
        _lastVisitColor = 'red';
        notifyListeners();
        return;
      }

      // Get callplan data - matching Titanium: parseInt(Alloy.Globals.jsonOSISAgentData.callplan_total_checkins)
      final checkinCountStr = jsonData['callplan_total_checkins']?.toString() ?? '0';
      final checkinCount = int.tryParse(checkinCountStr) ?? 0;
      final lastVisitDate = jsonData['callplan_last_visit_date']?.toString();

      // Check if rep is onsite - matching Titanium: Alloy.Globals.isRepOnsiteAndViewingAgentRecord()
      final isOnsite = _isRepOnsiteAndViewingAgentRecord();

      if (isOnsite) {
        // Currently onsite - matching Titanium: if (onsite)
        if (checkinCount > 0) {
          // Matching Titanium: if (checkinCount > 0) { $.agentLastVisit.text = Alloy.Globals.FormatOSISDateShort(...) }
          _lastVisit = _formatDateShort(lastVisitDate);
          _lastVisitColor = 'green';
          print('📅 Last Visit: $_lastVisit (GREEN - Currently Onsite)');
        } else {
          // Matching Titanium: else { $.agentLastVisit.text = "First Visit!"; }
          _lastVisit = 'First Visit!';
          _lastVisitColor = 'green';
          print('📅 Last Visit: First Visit! (GREEN - Currently Onsite)');
        }
      } else {
        // Not onsite - matching Titanium: else { ... }
        if (checkinCount > 0) {
          // Matching Titanium: if (checkinCount > 0) { $.agentLastVisit.text = Alloy.Globals.FormatOSISDateShort(...) }
          _lastVisit = _formatDateShort(lastVisitDate);
          _lastVisitColor = 'black';
          print('📅 Last Visit: $_lastVisit (BLACK - Not Onsite)');
        } else {
          // Matching Titanium: else { $.agentLastVisit.text = "N/A"; }
          _lastVisit = 'N/A';
          _lastVisitColor = 'red';
          print('📅 Last Visit: N/A (RED - Not Onsite, no checkins)');
        }
      }

      notifyListeners();
    } catch (e) {
      print('loadLastVisit: Error - $e');
      _lastVisit = 'N/A';
      _lastVisitColor = 'red';
      notifyListeners();
    }
  }

  /// Load licenses from AGENT_E_AND_O and AGENT_E_AND_O_LIM
  void loadLicenses() {
    try {
      _licenses.clear();
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadLicenses: No data available');
        notifyListeners();
        return;
      }

      final eAndO = jsonData['AGENT_E_AND_O'] as String? ?? '';
      final eAndOLim = jsonData['AGENT_E_AND_O_LIM'] as String? ?? '';
      final license1099Type = jsonData['AGENT_1099_TYPE'] as String? ?? '';

      // Format E&O date (matching JS formatDateShort logic)
      final licenseEO = _formatDateShort(eAndO);
      final licenseEODateToPass = licenseEO != '999999' ? licenseEO : 'Missing!';

      // Store E&O data for modal
      _eoLicenseName = 'E & O';
      _eoLicenseDate = licenseEODateToPass;
      
      // Format limit (matching JS logic: divide by 1,000,000 for millions)
      if (eAndOLim.isNotEmpty && eAndOLim != '0000000000') {
        try {
          final limitAmnt = int.parse(eAndOLim);
          if (limitAmnt > 0) {
            final limitInMillions = limitAmnt / 1000000;
            // Format to remove unnecessary decimals (e.g., 1.0 -> 1, 1.5 -> 1.5)
            final formattedLimit = limitInMillions % 1 == 0 
                ? limitInMillions.toInt().toString() 
                : limitInMillions.toString();
            _eoLicenseLimit = 'Limits: \$${formattedLimit}M';
          } else {
            _eoLicenseLimit = 'Limits: Missing!';
          }
        } catch (e) {
          _eoLicenseLimit = 'Limits: Missing!';
        }
      } else {
        _eoLicenseLimit = 'Limits: Missing!';
      }

      // Create license display string: "E & O [date]" or "E & O Missing!"
      final licenseString = 'E & O $licenseEODateToPass';
      _licenses.add(licenseString);

      print('📜 E&O License:');
      print('   Name: E & O');
      print('   Date: $licenseEODateToPass');
      print('   Limit: $_eoLicenseLimit');
      print('   Business Type (for future logic): $license1099Type');
      
      notifyListeners();
    } catch (e) {
      print('loadLicenses: Error - $e');
      notifyListeners();
    }
  }

  /// Load latitude and longitude from AGENT_PHY_LATITUDE and AGENT_PHY_LONGITUDE
  void loadLatLong() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadLatLong: No data available');
        _agentLatitude = null;
        _agentLongitude = null;
        _cachedAgentMapModel = null;
        notifyListeners();
        return;
      }

      final latStr = jsonData['AGENT_PHY_LATITUDE'] as String? ?? '';
      final longStr = jsonData['AGENT_PHY_LONGITUDE'] as String? ?? '';

      _agentLatitude = double.tryParse(latStr);
      _agentLongitude = double.tryParse(longStr);

      // Update cached agent map model with fresh data
      _cachedAgentMapModel = _createAgentMapModelFromJson(jsonData);

      print('📍 Latitude: $_agentLatitude, Longitude: $_agentLongitude');
      print('📍 Agent Map Model updated for agent: ${_cachedAgentMapModel?.agentNumber}');
      notifyListeners();
    } catch (e) {
      print('loadLatLong: Error - $e');
      _agentLatitude = null;
      _agentLongitude = null;
      _cachedAgentMapModel = null;
      notifyListeners();
    }
  }

  /// Create AgentMapModel from JSON data (helper method)
  AgentMapModel? _createAgentMapModelFromJson(Map<String, dynamic> jsonData) {
    try {
      // Format phone number
      final area = jsonData['AGENT_PH_AREA'] as String? ?? '';
      final nbr1 = jsonData['AGENT_PH_NBR1'] as String? ?? '';
      final nbr2 = jsonData['AGENT_PH_NBR2'] as String? ?? '';
      final phoneNumber = '$area-$nbr1-$nbr2';

      return AgentMapModel(
        agentNumber: jsonData['AGENT_NUMBER']?.toString() ?? '',
        agentCurrentStatus: jsonData['agent_current_status'] as String?,
        agentStatus: jsonData['AGENT_STATUS'] as String?,
        agentSuspCode: jsonData['AGENT_SUSP_CODE'] as String?,
        agentSuspDate: jsonData['AGENT_SUSP_DATE'] as String?,
        agentName1: jsonData['AGENT_NAME1'] as String? ?? '',
        agentAddress1: jsonData['AGENT_PHY_ADDR1'] as String?,
        agentAddress2: jsonData['AGENT_PHY_ADDR2'] as String?,
        agentCity: jsonData['AGENT_PHY_CITY'] as String?,
        agentState: jsonData['AGENT_PHY_ST'] as String?,
        agentZip1: jsonData['AGENT_PHY_ZIP1'] as String?,
        agentZip2: jsonData['AGENT_PHY_ZIP2'] as String?,
        lat: jsonData['AGENT_PHY_LATITUDE'] as String?,
        long: jsonData['AGENT_PHY_LONGITUDE'] as String?,
        agentPhoneNumber: phoneNumber,
        agentSunOpenTime: jsonData['AGENT_SUN_OPEN_TIME'] as String?,
        agentSunCloseTime: jsonData['AGENT_SUN_CLOSE_TIME'] as String?,
        agentMonOpenTime: jsonData['AGENT_MON_OPEN_TIME'] as String?,
        agentMonCloseTime: jsonData['AGENT_MON_CLOSE_TIME'] as String?,
        agentTuesOpenTime: jsonData['AGENT_TUES_OPEN_TIME'] as String?,
        agentTuesCloseTime: jsonData['AGENT_TUES_CLOSE_TIME'] as String?,
        agentWedOpenTime: jsonData['AGENT_WED_OPEN_TIME'] as String?,
        agentWedCloseTime: jsonData['AGENT_WED_CLOSE_TIME'] as String?,
        agentThurOpenTime: jsonData['AGENT_THUR_OPEN_TIME'] as String?,
        agentThurCloseTime: jsonData['AGENT_THUR_CLOSE_TIME'] as String?,
        agentFriOpenTime: jsonData['AGENT_FRI_OPEN_TIME'] as String?,
        agentFriCloseTime: jsonData['AGENT_FRI_CLOSE_TIME'] as String?,
        agentSatOpenTime: jsonData['AGENT_SAT_OPEN_TIME'] as String?,
        agentSatCloseTime: jsonData['AGENT_SAT_CLOSE_TIME'] as String?,
        agentCheckinEnabled: jsonData['AGENT_CHECKIN_ENABLED'] as String?,
        mktRepFullName: jsonData['marketing_rep_full_name'] as String?,
        mktRepEmail: jsonData['marketing_rep_email'] as String?,
      );
    } catch (e) {
      print('_createAgentMapModelFromJson: Error - $e');
      return null;
    }
  }

  /// Get AgentMapModel from current agent data
  /// Returns cached model if available, otherwise creates from fresh data
  AgentMapModel? getAgentMapModel() {
    // Return cached model if available (updated in loadLatLong)
    if (_cachedAgentMapModel != null) {
      return _cachedAgentMapModel;
    }

    // Fallback: create from fresh data if cache is not available
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        return null;
      }

      return _createAgentMapModelFromJson(jsonData);
    } catch (e) {
      print('getAgentMapModel: Error - $e');
      return null;
    }
  }

  /// Load address from AGENT_PHY_ADDR1, AGENT_PHY_ADDR2, AGENT_PHY_CITY, AGENT_PHY_ST, AGENT_PHY_ZIP1
  void loadAddr() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadAddr: No data available');
        return;
      }

      final addr1 = jsonData['AGENT_PHY_ADDR1'] as String? ?? '';
      final addr2 = jsonData['AGENT_PHY_ADDR2'] as String? ?? '';
      final city = jsonData['AGENT_PHY_CITY'] as String? ?? '';
      final state = jsonData['AGENT_PHY_ST'] as String? ?? '';
      final zip1 = jsonData['AGENT_PHY_ZIP1'] as String? ?? '';

      final street = '$addr1 $addr2'.trim();
      final cityStateZip = '$city, $state $zip1'.trim();

      print('📍 Physical Address:');
      print('   Street: $street');
      print('   City, State ZIP: $cityStateZip');
    } catch (e) {
      print('loadAddr: Error - $e');
    }
  }

  /// Load marketing advices from AGENT_MARKETING_ADVICE_NOTES (last 6 months only)
  void loadMarketingAdvices() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadMarketingAdvices: No data available');
        return;
      }

      final marketingAdvicesArray = jsonData['AGENT_MARKETING_ADVICE_NOTES'];
      
      if (marketingAdvicesArray == null || 
          (marketingAdvicesArray is List && marketingAdvicesArray.isEmpty)) {
        print('💡 Marketing Advices: No data available');
        return;
      }

      if (marketingAdvicesArray is! List) {
        print('loadMarketingAdvices: Invalid data format');
        return;
      }

      final sixMonthsAgo = DateTime.now().subtract(const Duration(days: 180));
      final filteredAdvices = <Map<String, dynamic>>[];

      for (var i = 0; i < marketingAdvicesArray.length; i++) {
        final advice = marketingAdvicesArray[i];
        if (advice is! Map<String, dynamic>) continue;

        final notesDate = advice['NOTES_DATE'] as String?;
        if (notesDate == null || notesDate.isEmpty) continue;

        // Parse date from YYYYMMDD format
        try {
          if (notesDate.length == 8) {
            final year = int.parse(notesDate.substring(0, 4));
            final month = int.parse(notesDate.substring(4, 6));
            final day = int.parse(notesDate.substring(6, 8));
            final adviceDate = DateTime(year, month, day);

            // Only include if within last 6 months
            if (adviceDate.isAfter(sixMonthsAgo) || adviceDate.isAtSameMomentAs(sixMonthsAgo)) {
              final noteDateFormatted = _formatDateShort(notesDate);
              filteredAdvices.add({
                'index': i,
                'createDate': noteDateFormatted,
                'createTime': advice['NOTES_CREATE_TIME'] as String? ?? '',
                'createUser': advice['NOTES_CREATE_USER'] as String? ?? '',
                'notesLines': advice['NOTES_LINES'] as String? ?? '',
                'subject': advice['NOTES_SUBJECT'] as String? ?? '',
              });
            }
          }
        } catch (e) {
          print('loadMarketingAdvices: Error parsing date $notesDate - $e');
        }
      }

      print('💡 Marketing Advices (last 6 months): ${filteredAdvices.length} items');
      for (var advice in filteredAdvices) {
        print('   [${advice['index']}] ${advice['subject']}');
        print('      Date: ${advice['createDate']} ${advice['createTime']}');
        print('      User: ${advice['createUser']}');
        print('      Notes: ${advice['notesLines']}');
      }
    } catch (e) {
      print('loadMarketingAdvices: Error - $e');
    }
  }

  /// Load rater from AGENT_COMPARATIVE_RATER
  void loadRater() {
    try {
      _rater.clear();
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadRater: No data available');
        _rater.add('Needs to be Updated!');
        notifyListeners();
        return;
      }

      final raterValue = jsonData['AGENT_COMPARATIVE_RATER'] as String? ?? '';
      
      if (raterValue.isEmpty) {
        print('⚡ Rater: Needs to be Updated! (RED)');
        _rater.add('Needs to be Updated!');
      } else {
        print('⚡ Rater: $raterValue');
        _rater.add(raterValue);
      }
      
      notifyListeners();
    } catch (e) {
      print('loadRater: Error - $e');
      _rater.add('Needs to be Updated!');
      notifyListeners();
    }
  }

  /// Load competitors from AGENT_COMPETITORS (only where IS_AGENT_ASSIGNED == "YES")
  void loadCompetitors() {
    try {
      _competitors.clear();
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadCompetitors: No data available');
        _competitors.add('Needs to be Updated!');
        notifyListeners();
        return;
      }

      final competitorsArray = jsonData['AGENT_COMPETITORS'];
      
      if (competitorsArray == null || 
          (competitorsArray is List && competitorsArray.isEmpty)) {
        print('🏢 Competitors: Needs to be Updated!');
        _competitors.add('Needs to be Updated!');
        notifyListeners();
        return;
      }

      if (competitorsArray is! List) {
        print('loadCompetitors: Invalid data format');
        _competitors.add('Needs to be Updated!');
        notifyListeners();
        return;
      }

      final filteredCompetitors = <Map<String, dynamic>>[];

      for (var competitor in competitorsArray) {
        if (competitor is! Map<String, dynamic>) continue;

        final isAssigned = competitor['IS_AGENT_ASSIGNED'] as String? ?? '';
        if (isAssigned == 'YES') {
          filteredCompetitors.add({
            'id': competitor['COMPETITOR_ID'] as String? ?? '',
            'name': competitor['COMPETITOR_COMPANY_NAME'] as String? ?? '',
            'state': competitor['COMPETITOR_STATE'] as String? ?? '',
          });
        }
      }

      if (filteredCompetitors.isEmpty) {
        print('🏢 Competitors: Needs to be Updated!');
        _competitors.add('Needs to be Updated!');
      } else {
        print('🏢 Competitors: ${filteredCompetitors.length} items');
        // Add competitor names to the list (following the JS pattern: just the company name)
        for (var competitor in filteredCompetitors) {
          final name = competitor['name'] as String? ?? '';
          if (name.isNotEmpty) {
            _competitors.add(name);
            print('   [${competitor['id']}] $name (${competitor['state']})');
        }
      }
      }
      
      notifyListeners();
    } catch (e) {
      print('loadCompetitors: Error - $e');
      _competitors.add('Needs to be Updated!');
      notifyListeners();
    }
  }

  /// Get current rater value for modal
  String? getCurrentRater() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) return null;
      
      final raterValue = jsonData['AGENT_COMPARATIVE_RATER'] as String? ?? '';
      final trimmedValue = raterValue.trim();
      return trimmedValue.isEmpty ? null : trimmedValue;
    } catch (e) {
      print('getCurrentRater: Error - $e');
      return null;
    }
  }

  /// Get all competitors with selection state for modal
  List<CompetitorItem> getAllCompetitors() {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) return [];
      
      final competitorsArray = jsonData['AGENT_COMPETITORS'];
      if (competitorsArray == null || (competitorsArray is List && competitorsArray.isEmpty)) {
        return [];
      }
      
      if (competitorsArray is! List) return [];
      
      final competitorsList = <CompetitorItem>[];
      for (var competitor in competitorsArray) {
        if (competitor is! Map<String, dynamic>) continue;
        
        final id = competitor['COMPETITOR_ID'] as String? ?? '';
        final name = competitor['COMPETITOR_COMPANY_NAME'] as String? ?? '';
        final state = competitor['COMPETITOR_STATE'] as String? ?? '';
        final isAssigned = competitor['IS_AGENT_ASSIGNED'] as String? ?? '';
        
        if (name.isNotEmpty) {
          competitorsList.add(CompetitorItem(
            id: id,
            name: name,
            state: state,
            isSelected: isAssigned == 'YES',
          ));
        }
      }
      
      return competitorsList;
    } catch (e) {
      print('getAllCompetitors: Error - $e');
      return [];
    }
  }

  /// Update rater value
  Future<bool> updateRater(String? raterValue) async {
    try {
      if (raterValue == null || raterValue.isEmpty) {
        print('updateRater: Rater value is empty');
        return false;
      }

      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('updateRater: lastPlaceViewedID not found');
        return false;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('updateRater: Could not extract agent number');
        return false;
      }

      print('updateRater: Updating rater to "$raterValue" for agent $agentNumber');

      // Call repository to update rater
      final result = await _agentUpdateRepository.updateAgentRater(
        agentNumber: agentNumber,
        raterValue: raterValue,
      );

      return result.fold(
        (failure) {
          print('updateRater: Failed - ${failure.message}');
          return false;
        },
        (_) {
          print('updateRater: Success - Refreshing data...');
          // Refresh agent data after successful update (fire and forget)
          refreshAgentData();
          return true;
        },
      );
    } catch (e) {
      print('updateRater: Error - $e');
      return false;
    }
  }

  /// Update competitors selection
  Future<bool> updateCompetitors(List<CompetitorItem> selectedCompetitors) async {
    try {
      // Extract competitor IDs from selected competitors
      final competitorIds = selectedCompetitors
          .where((competitor) => competitor.isSelected)
          .map((competitor) => competitor.id)
          .where((id) => id.isNotEmpty)
          .toList();

      // Note: Empty list is allowed - will send "0" to API
      print('updateCompetitors: Total competitors in list: ${selectedCompetitors.length}');
      print('updateCompetitors: Selected competitors: ${competitorIds.length}');
      if (competitorIds.isEmpty) {
        print('updateCompetitors: No competitors selected - will send "0" to API');
      } else {
        print('updateCompetitors: Competitor IDs: ${competitorIds.join(", ")}');
      }

      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('updateCompetitors: lastPlaceViewedID not found');
        return false;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('updateCompetitors: Could not extract agent number');
        return false;
      }

      print('updateCompetitors: Updating competitors for agent $agentNumber');
      print('updateCompetitors: Will send ${competitorIds.isEmpty ? "0" : competitorIds.join(", ")} to API');

      // Call repository to update competitors
      final result = await _agentUpdateRepository.updateAgentCompetitors(
        agentNumber: agentNumber,
        competitorIds: competitorIds,
      );

      return result.fold(
        (failure) {
          print('updateCompetitors: Failed - ${failure.message}');
          return false;
        },
        (_) {
          print('updateCompetitors: Success - Refreshing data...');
          // Refresh agent data after successful update (fire and forget)
          refreshAgentData();
          return true;
        },
      );
    } catch (e) {
      print('updateCompetitors: Error - $e');
      return false;
    }
  }

  /// Load contacts from Contacts array
  void loadContacts() {
    try {
      _contacts.clear();
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadContacts: No data available');
        notifyListeners();
        return;
      }

      final contactsArray = jsonData['Contacts'];
      
      if (contactsArray == null ||
          (contactsArray is List && contactsArray.isEmpty)) {
        print('👥 Contacts: No contacts available');
        notifyListeners();
        return;
      }

      if (contactsArray is! List) {
        print('loadContacts: Invalid data format');
        notifyListeners();
        return;
      }

      print('👥 Contacts: Processing ${contactsArray.length} items');
      
      for (var i = 0; i < contactsArray.length; i++) {
        final contact = contactsArray[i];
        if (contact is! Map<String, dynamic>) {
          print('   [${i + 1}] (Invalid format - skipped)');
          continue;
        }

        final contactId = i + 1;
        final name = contact['AGENT_CONTACT_NAME'] as String? ?? '';
        final title = contact['AGENT_CONTACT_TITLE'] as String? ?? '';
        final email = contact['AGENT_CONTACT_EMAIL'] as String? ?? '';

        // Format: "Name, Title\nEmail" (comma between name and title, email on new line)
        final String contactString;
        if (name.isEmpty && title.isEmpty && email.isEmpty) {
          contactString = '(Empty)';
          print('   [$contactId] (Empty)');
        } else {
          final nameTitleParts = <String>[];
          if (name.isNotEmpty) {
            nameTitleParts.add(name);
          }
          if (title.isNotEmpty) {
            nameTitleParts.add(title);
          }

          final nameTitle = nameTitleParts.join(', ');

          if (email.isNotEmpty) {
            contactString = '$nameTitle\n$email';
          } else {
            contactString = nameTitle;
          }

          print('   [$contactId] $name - $title');
          print('      Email: $email');
        }

        _contacts.add(contactString);
      }
      
      notifyListeners();
    } catch (e) {
      print('loadContacts: Error - $e');
      _contacts.clear();
      notifyListeners();
    }
  }

  /// Get contact data by displayed index (for modal editing)
  /// displayIndex is 0-based and maps directly to the Contacts array index
  ContactEditData? getContactByDisplayIndex(int displayIndex) {
    try {
      if (displayIndex < 0) {
        print('getContactByDisplayIndex: Invalid display index $displayIndex');
        return null;
      }

      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        return null;
      }
      
      final contactsArray = jsonData['Contacts'];
      if (contactsArray == null || contactsArray is! List) {
        return null;
      }

      if (displayIndex >= contactsArray.length) {
        print('getContactByDisplayIndex: Index $displayIndex out of range (${contactsArray.length} contacts)');
        return null;
      }

      final contact = contactsArray[displayIndex];
      if (contact is! Map<String, dynamic>) {
        return null;
      }

      final name = contact['AGENT_CONTACT_NAME'] as String? ?? '';
      final title = contact['AGENT_CONTACT_TITLE'] as String? ?? '';
      final email = contact['AGENT_CONTACT_EMAIL'] as String? ?? '';
      
      return ContactEditData(
        contactIndex: displayIndex,
        name: name,
        title: title,
        email: email,
      );
    } catch (e) {
      print('getContactByDisplayIndex: Error - $e');
      return null;
    }
  }

  /// Update contact data
  Future<bool> updateContact(ContactEditData contactData) async {
    try {
      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('updateContact: lastPlaceViewedID not found');
        return false;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('updateContact: Could not extract agent number');
        return false;
      }

      // Contact index in API is 1-based (1-5), but contactIndex in ContactEditData is 0-based
      // So we need to add 1 to convert from 0-based to 1-based
      final apiContactIndex = contactData.contactIndex + 1;

      // Validate contact index (must be 1-5)
      if (apiContactIndex < 1 || apiContactIndex > 5) {
        print('updateContact: Invalid contact index $apiContactIndex (must be 1-5)');
        return false;
      }

      print('updateContact: Updating contact $apiContactIndex for agent $agentNumber');
      print('updateContact: Name = "${contactData.name}", Title = "${contactData.title}", Email = "${contactData.email}"');

      // Call repository to update contact
      final result = await _agentUpdateRepository.updateAgentContact(
        agentNumber: agentNumber,
        contactIndex: apiContactIndex,
        name: contactData.name,
        title: contactData.title,
        email: contactData.email,
      );

      return result.fold(
        (failure) {
          print('updateContact: Failed - ${failure.message}');
          return false;
        },
        (_) {
          print('updateContact: Success - Refreshing data...');
          // Refresh agent data after successful update (fire and forget)
          refreshAgentData();
          return true;
        },
      );
    } catch (e) {
      print('updateContact: Error - $e');
      return false;
    }
  }

  /// Delete contact
  Future<bool> deleteContact(int contactIndex) async {
    try {
      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('deleteContact: lastPlaceViewedID not found');
        return false;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('deleteContact: Could not extract agent number');
        return false;
      }

      // Contact index in API is 1-based (1-5), but contactIndex parameter is 0-based
      // So we need to add 1 to convert from 0-based to 1-based
      final apiContactIndex = contactIndex + 1;

      // Validate contact index (must be 1-5)
      if (apiContactIndex < 1 || apiContactIndex > 5) {
        print('deleteContact: Invalid contact index $apiContactIndex (must be 1-5)');
        return false;
      }

      print('deleteContact: Deleting contact $apiContactIndex for agent $agentNumber');

      // Call repository to delete contact
      final result = await _agentUpdateRepository.deleteAgentContact(
        agentNumber: agentNumber,
        contactIndex: apiContactIndex,
      );

      return result.fold(
        (failure) {
          print('deleteContact: Failed - ${failure.message}');
          return false;
        },
        (_) {
          print('deleteContact: Success - Refreshing data...');
          // Refresh agent data after successful deletion (fire and forget)
          refreshAgentData();
          return true;
        },
      );
    } catch (e) {
      print('deleteContact: Error - $e');
      return false;
    }
  }

  /// Get state from ServerStateService
  String _getState() {
    return _serverStateService.getCurrentState();
  }

  /// Save agent to recently viewed agents array
  /// Matches JavaScript implementation: saveToRecentlyViewedAgentsArray()
  Future<void> saveToRecentlyViewedAgentsArray() async {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('saveToRecentlyViewedAgentsArray: No agent data available');
        return;
      }

      // Get state (FL or TX)
      final state = _getState();
      final recentlyViewedKey = state == 'FL' 
          ? _recentlyViewedAgentsFLKey 
          : _recentlyViewedAgentsTXKey;

      print('saveToRecentlyViewedAgentsArray: Using state=$state, key=$recentlyViewedKey');

      // Get agent data
      final agentNumber = jsonData['AGENT_NUMBER'] as String? ?? '';
      final agentName1 = jsonData['AGENT_NAME1'] as String? ?? '';
      final agentCity = jsonData['AGENT_PHY_CITY'] as String? ?? '';
      final agentCurrentStatus = jsonData['agent_current_status'] as String? ?? '';

      if (agentNumber.isEmpty) {
        print('saveToRecentlyViewedAgentsArray: Agent number is empty, skipping');
        return;
      }

      // Get previously saved array
      String? recentlyViewedAgentsJson = _storageService.getString(recentlyViewedKey);
      List<Map<String, dynamic>> recentlyViewedAgentsArray = [];

      if (recentlyViewedAgentsJson != null && recentlyViewedAgentsJson.isNotEmpty) {
        try {
          final decoded = jsonDecode(recentlyViewedAgentsJson) as List<dynamic>;
          recentlyViewedAgentsArray = decoded
              .map((item) => item as Map<String, dynamic>)
              .toList();
        } catch (e) {
          print('saveToRecentlyViewedAgentsArray: Error parsing existing array: $e');
          recentlyViewedAgentsArray = [];
        }
      }

      // Format agent number with :XXXXXX suffix (matching JS format)
      final agentNumberWithSuffix = '$agentNumber:XXXXXX';

      // Remove all previous entries of this agent (since it will be added to the beginning)
      recentlyViewedAgentsArray.removeWhere((agent) {
        final existingAgentNumber = agent['agent_number'] as String? ?? '';
        return existingAgentNumber == agentNumberWithSuffix;
      });

      // Check length, and if larger than 19, then only keep the first 19 elements
      if (recentlyViewedAgentsArray.length > 19) {
        recentlyViewedAgentsArray = recentlyViewedAgentsArray.sublist(0, 19);
      }

      // Create new object to add to the array
      final newAgentObjectToAdd = {
        'agent_name1': agentName1,
        'agent_number': agentNumberWithSuffix,
        'agent_city': agentCity,
        'agent_current_status': agentCurrentStatus,
      };

      // Add new object to very beginning
      recentlyViewedAgentsArray.insert(0, newAgentObjectToAdd);

      // Save back modified array
      final updatedJson = jsonEncode(recentlyViewedAgentsArray);
      await _storageService.saveString(recentlyViewedKey, updatedJson);

      print('saveToRecentlyViewedAgentsArray: Saved agent $agentNumberWithSuffix to recently viewed (Total: ${recentlyViewedAgentsArray.length})');
    } catch (e) {
      print('saveToRecentlyViewedAgentsArray: Error - $e');
      // Don't throw error, just log it
    }
  }

  /// Load and process agent production data
  /// Implements the JavaScript loadAgentProdData logic
  Future<void> loadAgentProductionData() async {
    try {
      // Reset metrics first to clear previous agent's data
      _resetPerformanceMetrics();
      
      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        lastPlaceViewedID = _defaultPlaceID;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('loadAgentProductionData: Could not extract agent number');
        return;
      }

      // Get state from ServerStateService (TX or FL)
      final state = _getState();
      
      // Get report date - always one month backward from current month
      final rptDate = _dateHelper.getPreviousMonthDate();

      print('loadAgentProductionData: Fetching data for office=$agentNumber, state=$state, rptDate=$rptDate');

      final result = await _agentProductionUseCase.call(
        office: agentNumber,
        state: state,
        rptDate: rptDate,
      );

      if (result is agent_prod_repo.Right<dynamic, AgentProductionEntity>) {
        final entity = (result as agent_prod_repo.Right<dynamic, AgentProductionEntity>).value;
        // Check if response is empty: {"success": []}
        final isEmptyResponse = entity.rawData.containsKey('success') &&
            entity.rawData['success'] is List &&
            (entity.rawData['success'] as List).isEmpty;
        
        if (entity.data != null && entity.data!.isNotEmpty && !isEmptyResponse) {
          _processAgentProductionData(entity.data!);
          _reportDate = rptDate;
          notifyListeners();
        } else {
          _resetPerformanceMetrics();
          _reportDate = rptDate;
          notifyListeners();
        }
      } else {
        _resetPerformanceMetrics();
        notifyListeners();
      }
    } catch (e) {
      print('loadAgentProductionData: Error - $e');
    }
  }

  /// Process agent production data (implements JavaScript loadAgentProdData logic)
  void _processAgentProductionData(List<dynamic> agentData) {
    // Initialize totals with 0.00001 (matching JS logic)
    double allWpMtd = 0.00001;
    double allPifMtd = 0.00001;
    double allNbcMtd = 0.00001;
    double allRqcMtd = 0.00001;
    double allIlMtd = 0.00001;
    double allEpMtd = 0.00001;
    double allWpMtdDeltaD = 0.00001;
    double allPifMtdDeltaD = 0.00001;
    double allNbcMtdDeltaD = 0.00001;
    double allRqcMtdDeltaD = 0.00001;

    double allWpYtd = 0.00001;
    double allNbcYtd = 0.00001;
    double allRqcYtd = 0.00001;
    double allIlYtd = 0.00001;
    double allEpYtd = 0.00001;
    double allWpYtdDeltaD = 0.00001;
    double allNbcYtdDeltaD = 0.00001;
    double allRqcYtdDeltaD = 0.00001;

    double allWpItd = 0.00001;
    double allNbcItd = 0.00001;
    double allRqcItd = 0.00001;
    double allIlItd = 0.00001;
    double allEpItd = 0.00001;
    double allWpItdDeltaD = 0.00001;
    double allNbcItdDeltaD = 0.00001;
    double allRqcItdDeltaD = 0.00001;

    // Sum up all records
    for (var item in agentData) {
      allWpMtd += (item.wpMtd ?? 0.0);
      allPifMtd += (item.pifMtd ?? 0.0);
      allNbcMtd += (item.nbcMtd ?? 0.0);
      allRqcMtd += (item.rqcMtd ?? 0.0);
      allIlMtd += (item.ilMtd ?? 0.0);
      allEpMtd += (item.epMtd ?? 0.0);
      allWpMtdDeltaD += (item.wpMtdDeltaD ?? 0.0);
      allPifMtdDeltaD += (item.pifMtdDeltaD ?? 0.0);
      allNbcMtdDeltaD += (item.nbcMtdDeltaD ?? 0.0);
      allRqcMtdDeltaD += (item.rqcMtdDeltaD ?? 0.0);

      allWpYtd += (item.wpYtd ?? 0.0);
      allNbcYtd += (item.nbcYtd ?? 0.0);
      allRqcYtd += (item.rqcYtd ?? 0.0);
      allIlYtd += (item.ilYtd ?? 0.0);
      allEpYtd += (item.epYtd ?? 0.0);
      allWpYtdDeltaD += (item.wpYtdDeltaD ?? 0.0);
      allNbcYtdDeltaD += (item.nbcYtdDeltaD ?? 0.0);
      allRqcYtdDeltaD += (item.rqcYtdDeltaD ?? 0.0);

      allWpItd += (item.wpItd ?? 0.0);
      allNbcItd += (item.nbcItd ?? 0.0);
      allRqcItd += (item.rqcItd ?? 0.0);
      allIlItd += (item.ilItd ?? 0.0);
      allEpItd += (item.epItd ?? 0.0);
      allWpItdDeltaD += (item.wpItdDeltaD ?? 0.0);
      allNbcItdDeltaD += (item.nbcItdDeltaD ?? 0.0);
      allRqcItdDeltaD += (item.rqcItdDeltaD ?? 0.0);
    }

    _rawYtdWp = allWpYtd < 0.001 && allWpYtd > -0.001 ? 0 : allWpYtd;
    _rawYtdWpDelta = allWpYtdDeltaD.abs() < 0.001 ? 0 : allWpYtdDeltaD;
    _hasProductionData = true;

    // Process PIF (same for MTD, YTD, ITD)
    _processPIF(allPifMtd, allPifMtdDeltaD);

    // Process NB Apps
    _processNBApps(allNbcMtd, allNbcMtdDeltaD, allNbcYtd, allNbcYtdDeltaD, allNbcItd, allNbcItdDeltaD);

    // Process Requotes
    _processRequotes(allRqcMtd, allRqcMtdDeltaD, allRqcYtd, allRqcYtdDeltaD, allRqcItd, allRqcItdDeltaD);

    // Process Loss Ratio
    _processLossRatio(allIlMtd, allEpMtd, allIlYtd, allEpYtd, allIlItd, allEpItd);

    // Process Written Premium
    _processWrittenPremium(allWpMtd, allWpMtdDeltaD, allWpYtd, allWpYtdDeltaD, allWpItd, allWpItdDeltaD);

    // Process Penetration
    _processPenetration(allNbcMtd);
  }

  /// Process PIF (Policies In Force) - same value for MTD, YTD, ITD
  void _processPIF(double pifMtd, double pifMtdDeltaD) {
    // Format value
    String value;
    String symbol = '';
    if (pifMtd > 1000) {
      value = (pifMtd / 1000).toStringAsFixed(1);
      symbol = 'K';
    } else {
      value = pifMtd.toInt().toString();
    }

    _monthlyInforcePolicy = value;
    _monthlyInforcePolicyColor = _calculatePIFColor(pifMtd, pifMtdDeltaD);
    _ytdInforcePolicy = value;
    _ytdInforcePolicyColor = _calculatePIFColor(pifMtd, pifMtdDeltaD);
    _itdInforcePolicy = value;
    _itdInforcePolicyColor = _calculatePIFColor(pifMtd, pifMtdDeltaD);
  }

  String _calculatePIFColor(double pifMtd, double pifMtdDeltaD) {
    double pifChange = 0;
    if (pifMtdDeltaD == 0.00001 && pifMtd == 0.00001) {
      pifChange = 0;
    } else {
      pifChange = ((pifMtdDeltaD / pifMtd) * 100).toInt().toDouble();
    }
    if (pifChange >= 999) pifChange = 999;
    if (pifChange <= -999) pifChange = -999;

    // Thresholds (TODO: Replace with actual values from config)
    const thresholdGreen = 5.0;
    const thresholdYellow = 0.0;
    const thresholdOrange = -5.0;

    if (pifChange >= thresholdGreen) return 'GREEN';
    if (pifChange >= thresholdYellow) return 'YELLOW';
    if (pifChange >= thresholdOrange) return 'ORANGE';
    return 'RED';
  }

  /// Process NB Apps (New Business Count)
  void _processNBApps(double nbcMtd, double nbcMtdDeltaD, double nbcYtd, double nbcYtdDeltaD, double nbcItd, double nbcItdDeltaD) {
    // MTD
    _monthlyNewBusinessApp = _formatCount(nbcMtd);
    _monthlyNewBusinessAppColor = _calculateNBColor(nbcMtd, nbcMtdDeltaD);

    // YTD
    _ytdNewBusinessApp = _formatCount(nbcYtd);
    _ytdNewBusinessAppColor = _calculateNBColor(nbcYtd, nbcYtdDeltaD);

    // ITD
    _itdNewBusinessApp = _formatCount(nbcItd);
    _itdNewBusinessAppColor = _calculateNBColor(nbcItd, nbcItdDeltaD);
  }

  String _formatCount(double value) {
    if (value > 1000) {
      return (value / 1000).toStringAsFixed(1);
    } else {
      return value.toInt().toString();
    }
  }

  String _calculateNBColor(double nbc, double nbcDeltaD) {
    double change = 0;
    if (nbcDeltaD == 0.00001 && nbc == 0.00001) {
      change = 0;
    } else {
      change = ((nbcDeltaD / nbc) * 100).toInt().toDouble();
    }
    if (change >= 999) change = 999;
    if (change <= -999) change = -999;

    // Thresholds (TODO: Replace with actual values)
    const thresholdGreen = 10.0;
    const thresholdYellow = 0.0;
    const thresholdOrange = -10.0;

    if (change >= thresholdGreen) return 'GREEN';
    if (change >= thresholdYellow) return 'YELLOW';
    if (change >= thresholdOrange) return 'ORANGE';
    return 'RED';
  }

  /// Process Requotes (RQC)
  void _processRequotes(double rqcMtd, double rqcMtdDeltaD, double rqcYtd, double rqcYtdDeltaD, double rqcItd, double rqcItdDeltaD) {
    // MTD
    _monthlyRequests = _formatCount(rqcMtd);
    _monthlyRequestsColor = _calculateRQCColor(rqcMtd, rqcMtdDeltaD);

    // YTD
    _ytdRequests = _formatCount(rqcYtd);
    _ytdRequestsColor = _calculateRQCColor(rqcYtd, rqcYtdDeltaD);

    // ITD
    _itdRequests = _formatCount(rqcItd);
    _itdRequestsColor = _calculateRQCColor(rqcItd, rqcItdDeltaD);
  }

  String _calculateRQCColor(double rqc, double rqcDeltaD) {
    double change = 0;
    if (rqcDeltaD == 0.00001 && rqc == 0.00001) {
      change = 0;
    } else {
      change = ((rqcDeltaD / rqc) * 100).toInt().toDouble();
    }
    if (change >= 999) change = 999;
    if (change <= -999) change = -999;

    // Thresholds (TODO: Replace with actual values)
    const thresholdGreen = 10.0;
    const thresholdYellow = 0.0;
    const thresholdOrange = -10.0;

    if (change >= thresholdGreen) return 'GREEN';
    if (change >= thresholdYellow) return 'YELLOW';
    if (change >= thresholdOrange) return 'ORANGE';
    return 'RED';
  }

  /// Process Loss Ratio
  void _processLossRatio(double ilMtd, double epMtd, double ilYtd, double epYtd, double ilItd, double epItd) {
    // MTD
    int percentMtd = ((ilMtd / epMtd) * 100).toInt();
    if (percentMtd >= 999) percentMtd = 999;
    if (percentMtd <= -999) percentMtd = -999;
    if (ilMtd == 0.00001) percentMtd = 0;
    _monthlyLossRatio = percentMtd.toString();
    _monthlyLossRatioColor = _calculateLossRatioColor(percentMtd);

    // YTD
    int percentYtd = ((ilYtd / epYtd) * 100).toInt();
    if (percentYtd >= 999) percentYtd = 999;
    if (percentYtd <= -999) percentYtd = -999;
    if (ilYtd == 0.00001) percentYtd = 0;
    _ytdLossRatio = percentYtd.toString();
    _ytdLossRatioColor = _calculateLossRatioColor(percentYtd);

    // ITD
    int percentItd = ((ilItd / epItd) * 100).toInt();
    if (percentItd >= 999) percentItd = 999;
    if (percentItd <= -999) percentItd = -999;
    if (ilItd == 0.00001) percentItd = 0;
    _itdLossRatio = percentItd.toString();
    _itdLossRatioColor = _calculateLossRatioColor(percentItd);
  }

  String _calculateLossRatioColor(int percent) {
    // Thresholds (TODO: Replace with actual values)
    const thresholdGreen = 60;
    const thresholdYellow = 80;
    const thresholdOrange = 100;

    if (percent <= thresholdGreen) return 'GREEN';
    if (percent <= thresholdYellow) return 'YELLOW';
    if (percent <= thresholdOrange) return 'ORANGE';
    return 'RED';
  }

  /// Process Written Premium
  void _processWrittenPremium(double wpMtd, double wpMtdDeltaD, double wpYtd, double wpYtdDeltaD, double wpItd, double wpItdDeltaD) {
    // MTD
    _monthlyWrittenPremium = _formatWrittenPremium(wpMtd);
    _monthlyWrittenPremiumColor = _calculateWPColor(wpMtd, wpMtdDeltaD);

    // YTD
    _ytdWrittenPremium = _formatWrittenPremiumYTD(wpYtd);
    _ytdWrittenPremiumColor = _calculateWPColor(wpYtd, wpYtdDeltaD);

    // ITD
    _itdWrittenPremium = _formatWrittenPremiumITD(wpItd);
    _itdWrittenPremiumColor = _calculateWPColor(wpItd, wpItdDeltaD);
  }

  /// Format Written Premium with K/M shorthand notation (matches home screen format)
  /// (K) = thousand (1K = 1,000)
  /// (M) = million (1M = 1,000,000)
  String _formatWrittenPremium(double value) {
    if (value.isNaN || value.abs() < 0.0001) {
      return '0';
    }
    
    final num = value.abs();
    final sign = value < 0 ? '-' : '';
    
    if (num >= 1000000) {
      // Millions
      return '$sign${(num / 1000000).toStringAsFixed(1)}M';
    } else if (num >= 1000) {
      // Thousands
      return '$sign${(num / 1000).toStringAsFixed(1)}K';
    } else {
      return '$sign${num.toStringAsFixed(0)}';
    }
  }

  /// Format Written Premium YTD with K/M shorthand notation (matches home screen format)
  /// (K) = thousand (1K = 1,000)
  /// (M) = million (1M = 1,000,000)
  String _formatWrittenPremiumYTD(double value) {
    if (value.isNaN || value.abs() < 0.0001) {
      return '0';
    }
    
    final num = value.abs();
    final sign = value < 0 ? '-' : '';
    
    if (num >= 1000000) {
      // Millions
      return '$sign${(num / 1000000).toStringAsFixed(1)}M';
    } else if (num >= 1000) {
      // Thousands
      return '$sign${(num / 1000).toStringAsFixed(1)}K';
    } else {
      return '$sign${num.toStringAsFixed(0)}';
    }
  }

  /// Format Written Premium ITD with K/M shorthand notation (matches JavaScript implementation)
  /// (K) = thousand (1K = 1,000)
  /// (M) = million (1M = 1,000,000)
  /// ITD has different formatting rules than YTD:
  /// - >= 1M or <= -1M: 2 decimal places with M
  /// - >= 10K or <= -10K: integer with K
  /// - >= 1K or <= -1K: 1 decimal place with K
  /// - >= 0 and < 1: 0
  /// - else: integer
  String _formatWrittenPremiumITD(double value) {
    if (value.isNaN || value.abs() < 0.0001) {
      return '0';
    }
    
    final num = value.abs();
    final sign = value < 0 ? '-' : '';
    
    // Check original value for >= 1M or <= -1M
    if (value >= 1000000 || value <= -1000000) {
      // Millions: 2 decimal places
      return '$sign${(num / 1000000).toStringAsFixed(2)}M';
    } else if (value >= 10000 || value <= -10000) {
      // 10K or more: integer (no decimals)
      return '$sign${(num / 1000).toInt()}K';
    } else if (value >= 1000 || value <= -1000) {
      // 1K to 10K: 1 decimal place
      return '$sign${(num / 1000).toStringAsFixed(1)}K';
    } else if (value >= 0 && value < 1) {
      // Less than 1
      return '0';
    } else {
      // Less than 1K: integer
      return '$sign${num.toInt()}';
    }
  }

  String _calculateWPColor(double wp, double wpDeltaD) {
    double change = 0;
    if (wpDeltaD == 0.00001 && wp == 0.00001) {
      change = 0;
    } else {
      change = ((wpDeltaD / wp) * 100).toInt().toDouble();
    }
    if (change >= 999) change = 999;
    if (change <= -999) change = -999;

    // Thresholds (TODO: Replace with actual values)
    const thresholdGreen = 5.0;
    const thresholdYellow = 0.0;
    const thresholdOrange = -5.0;

    if (change >= thresholdGreen) return 'GREEN';
    if (change >= thresholdYellow) return 'YELLOW';
    if (change >= thresholdOrange) return 'ORANGE';
    return 'RED';
  }

  /// Reset all performance metrics to default/empty values
  void _resetPerformanceMetrics() {
    _hasProductionData = false;
    _rawYtdWp = 0;
    _rawYtdWpDelta = 0;
    // Monthly
    _monthlyNewBusinessApp = '0';
    _monthlyRequests = '0';
    _monthlyWrittenPremium = '0';
    _monthlyInforcePolicy = '0';
    _monthlyLossRatio = '0';
    _monthlyPenetration = '0';
    _monthlyNewBusinessAppColor = '';
    _monthlyRequestsColor = '';
    _monthlyWrittenPremiumColor = '';
    _monthlyInforcePolicyColor = '';
    _monthlyLossRatioColor = '';
    _monthlyPenetrationColor = '';

    // YTD
    _ytdNewBusinessApp = '0';
    _ytdRequests = '0';
    _ytdWrittenPremium = '0';
    _ytdInforcePolicy = '0';
    _ytdLossRatio = '0';
    _ytdPenetration = '0';
    _ytdNewBusinessAppColor = '';
    _ytdRequestsColor = '';
    _ytdWrittenPremiumColor = '';
    _ytdInforcePolicyColor = '';
    _ytdLossRatioColor = '';
    _ytdPenetrationColor = '';

    // ITD
    _itdNewBusinessApp = '0';
    _itdRequests = '0';
    _itdWrittenPremium = '0';
    _itdInforcePolicy = '0';
    _itdLossRatio = '0';
    _itdPenetration = '0';
    _itdNewBusinessAppColor = '';
    _itdRequestsColor = '';
    _itdWrittenPremiumColor = '';
    _itdInforcePolicyColor = '';
    _itdLossRatioColor = '';
    _itdPenetrationColor = '';

    print('_resetPerformanceMetrics: All metrics reset to default values');
  }

  /// Fetch and show drilldown data for a specific metric
  /// dataType: 'NBC' (New Business), 'WP' (Written Premium), 'RQC' (Requotes), 'PIF' (Policy InForce)
  /// viewLevel: 'MTD', 'YTD', or 'ITD'
  Future<void> showDrilldownData(
    BuildContext context,
    String dataType,
    String viewLevel,
    GlobalKey? anchorKey,
  ) async {
    if (_agentProductionDrilldownUseCase == null) {
      print('showDrilldownData: Drilldown use case not available');
      return;
    }

    try {
      setLoading(true);

      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        lastPlaceViewedID = _defaultPlaceID;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        print('showDrilldownData: Could not extract agent number');
        setLoading(false);
        return;
      }

      // Get state from ServerStateService (TX or FL)
      final state = _getState();

      // Get report date - use the same as production data
      final rptDate = _reportDate.isNotEmpty
          ? _reportDate
          : _dateHelper.getPreviousMonthDate();

      print(
          'showDrilldownData: Fetching drilldown for office=$agentNumber, state=$state, rptDate=$rptDate, dataType=$dataType, viewLevel=$viewLevel');

      final result = await _agentProductionDrilldownUseCase!.call(
        office: agentNumber,
        state: state,
        rptDate: rptDate,
      );

      setLoading(false);

      if (result is agent_prod_repo.Right<dynamic, AgentProductionDrilldownEntity>) {
        final entity =
            (result as agent_prod_repo.Right<dynamic, AgentProductionDrilldownEntity>)
                .value;

        if (entity.data != null && entity.data!.isNotEmpty) {
          // Build chart data array from prefix data
          final chartDataArray = <ChartDataItem>[];
          final osisAPIProperty = '${dataType}_$viewLevel'; // e.g., "WP_MTD"

          for (final item in entity.data!) {
            final value = item.getValue(dataType, viewLevel);
            if (value != null && value > 0) {
              chartDataArray.add(
                ChartDataItem(
                  name: item.prefix ?? 'Unknown',
                  value: value,
                ),
              );
            }
          }

          // Determine chart title
          String chartTitleDescription = viewLevel;
          switch (dataType) {
            case 'NBC':
              chartTitleDescription += ': New Business';
              break;
            case 'WP':
              chartTitleDescription += ': Written Premium';
              break;
            case 'RQC':
              chartTitleDescription += ': Requotes';
              break;
            case 'PIF':
              chartTitleDescription += ': Policy InForce';
              break;
            default:
              chartTitleDescription += ': $dataType';
          }

          // Show modal with chart if data exists
          if (chartDataArray.isNotEmpty) {
            await PerformanceMetricsDrilldownModalWidget.show(
              context: context,
              chartTitle: chartTitleDescription,
              chartData: chartDataArray,
              anchorKey: anchorKey,
            );
          } else {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Center(
                  child: Text(
                    'No data available for $chartTitleDescription',
                    style: TextStyle(
                      color: AppColors.error,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                backgroundColor: const Color(0xFFF7FAFD),
                behavior: SnackBarBehavior.fixed,
              ),
            );
          }
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Center(
                child: Text(
                  'No drilldown data available',
                  style: TextStyle(
                    color: AppColors.error,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              backgroundColor: const Color(0xFFF7FAFD),
              behavior: SnackBarBehavior.fixed,
            ),
          );
        }
      } else {
        final error =
            (result as agent_prod_repo.Left<dynamic, AgentProductionDrilldownEntity>)
                .value;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error loading drilldown data: ${error.message}'),
            backgroundColor: AppColors.error,
          ),
        );
      }
    } catch (e) {
      setLoading(false);
      print('showDrilldownData: Error - $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error loading drilldown data: $e'),
          backgroundColor: AppColors.error,
        ),
      );
    }
  }

  /// Process Penetration
  void _processPenetration(double nbcMtd) {
    try {
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        _monthlyPenetration = '?';
        _monthlyPenetrationColor = 'WHITE';
        _ytdPenetration = '?';
        _ytdPenetrationColor = 'WHITE';
        _itdPenetration = '?';
        _itdPenetrationColor = 'WHITE';
        return;
      }

      final premVolumeStr = jsonData['AGENT_PREM_VOLUME'] as String? ?? '0';
      final premVolume = int.tryParse(premVolumeStr) ?? 0;

      if (premVolume > 0) {
        int percentPenetration = ((nbcMtd / premVolume) * 100).toInt();
        if (percentPenetration > -1 && percentPenetration < 1) percentPenetration = 0;
        if (nbcMtd == 0.00001) percentPenetration = 0;

        _monthlyPenetration = percentPenetration.toString();
        _ytdPenetration = percentPenetration.toString();
        _itdPenetration = percentPenetration.toString();

        // Thresholds (TODO: Replace with actual values)
        const thresholdGreen = 10;
        const thresholdYellow = 5;
        const thresholdOrange = 0;

        String color;
        if (percentPenetration >= thresholdGreen) {
          color = 'GREEN';
        } else if (percentPenetration >= thresholdYellow) {
          color = 'YELLOW';
        } else if (percentPenetration >= thresholdOrange) {
          color = 'ORANGE';
        } else {
          color = 'RED';
        }

        _monthlyPenetrationColor = color;
        _ytdPenetrationColor = color;
        _itdPenetrationColor = color;
      } else {
        _monthlyPenetration = '?';
        _monthlyPenetrationColor = 'WHITE';
        _ytdPenetration = '?';
        _ytdPenetrationColor = 'WHITE';
        _itdPenetration = '?';
        _itdPenetrationColor = 'WHITE';
      }
    } catch (e) {
      print('_processPenetration: Error - $e');
      _monthlyPenetration = '?';
      _monthlyPenetrationColor = 'WHITE';
      _ytdPenetration = '?';
      _ytdPenetrationColor = 'WHITE';
      _itdPenetration = '?';
      _itdPenetrationColor = 'WHITE';
    }
  }

  void startAutoCheckInTimer() {
    // Don't cancel if timer is already running - just ensure it's running
    if (_autoCheckInTimer != null && _autoCheckInTimer!.isActive) {
      print('SummaryViewModel: Timer is already running, skipping restart');
      return;
    }
    
    _autoCheckInTimer?.cancel();
    
    print('********/////Starting user status update timer from SummaryViewModel\\\\\\********');
    _autoCheckInTimer = Timer.periodic(const Duration(seconds: 57), (timer) {

      updateUserCheckInStatus();
    });
    
    print('SummaryViewModel: Auto status update timer started (57 seconds interval)');
  }

  /// Stop auto check-out timer
  void stopAutoCheckInTimer() {
    _autoCheckInTimer?.cancel();
    _autoCheckInTimer = null;
    print('SummaryViewModel: Auto check-out timer stopped');
  }

  /// Update user check-in status and handle check-out logic
  Future<void> updateUserCheckInStatus() async {
    try {
      print('SummaryViewModel: updateUserCheckInStatus called');
      
      // Get username and password
      final username = _authLocalDataSource.getLoginUsername();
      final password = _authLocalDataSource.getPassword();

      if (username == null || username.isEmpty || password == null || password.isEmpty) {
        print('SummaryViewModel: Username or password not found');
        return;
      }

      // Get marketing rep check status (equivalent to Alloy.Globals.osis.marketingRepCheckStatus)
      final userStatus = await _checkInRemoteDataSource.getMarketingRepCheckStatus(
        username: username,
        password: password,
      );

      // Save user data to SharedPreferences (equivalent to Ti.App.Properties.setObject('userAboutMe', user))
      final userDataJson = jsonEncode(userStatus);
      await _authLocalDataSource.saveUserData(userDataJson);

      final currentCheckedInAgent = userStatus['current_checked_in_agent']?.toString() ?? '';
      print('SummaryViewModel: Current checked in agent: $currentCheckedInAgent');

      // Update UI to reflect current status (this will update toggle state via isCheckedIn getter)
      loadLastVisit();
      notifyListeners();

      // Check if user is checked in - if yes, handle automatic check-out logic
      if (currentCheckedInAgent.isNotEmpty) {
        print('SummaryViewModel: User IS checked in at agent: $currentCheckedInAgent');
        
        // Get lastCheckOUTAgent from SharedPreferences
        // If this key exists, it means the checkout search was performed (even if it returned 0 agents)
        // The structure is: { "agents": [...] } (AgentSearchResponseModel format)
        final lastCheckOUTAgentJson = _storageService.getString('lastCheckOUTAgent');
        
        if (lastCheckOUTAgentJson != null && lastCheckOUTAgentJson.isNotEmpty) {
          try {
            // Parse the AgentSearchResponseModel structure
            final lastCheckOUTAgentData = jsonDecode(lastCheckOUTAgentJson) as Map<String, dynamic>;
            final lastCheckOUTAgentList = lastCheckOUTAgentData['agents'] as List<dynamic>? ?? [];
            
            print('SummaryViewModel: lastCheckOUTAgent found with ${lastCheckOUTAgentList.length} agents');
            
            // Count how many times the checked-in agent appears in the checkout results
            int numGeoAgentMatches = 0;
            
            for (final agent in lastCheckOUTAgentList) {
              if (agent is Map<String, dynamic>) {
                // AgentSearchResponseModel uses 'agent_number' field (snake_case in JSON)
                final agentNumber = agent['agent_number']?.toString() ?? '';
                if (agentNumber == currentCheckedInAgent) {
                  numGeoAgentMatches++; // Match found - user is still onsite
                }
              }
            }
            
            print('SummaryViewModel: OUT - # of geo OUT matches = $numGeoAgentMatches');
            
            // If NO match found - user left the agent location (or array is empty)
            if (numGeoAgentMatches < 1) {
              // Get current counter value
              int outOfGeoFenceRangeCount = _storageService.getInt('outOfGeoFenceRangeCount') ?? 0;
              print('SummaryViewModel: OUT - no match counter = $outOfGeoFenceRangeCount');
              
              // If counter > 3 (meaning 4 consecutive checks failed), perform checkout
              if (outOfGeoFenceRangeCount > 3) {
                print('SummaryViewModel: Counter exceeded 3, performing automatic check-out');
                
                // Reset counter
                await _storageService.saveInt('outOfGeoFenceRangeCount', 0);
                
                // Perform check-out
                await _performCheckOut(
                  username: username!,
                  currentCheckedInAgent: currentCheckedInAgent,
                  visitId: userStatus['current_checked_in_visit_id']?.toString() ?? '',
                );
              } else {
                // Increment counter
                outOfGeoFenceRangeCount++;
                await _storageService.saveInt('outOfGeoFenceRangeCount', outOfGeoFenceRangeCount);
                print('SummaryViewModel: Incremented outOfGeoFenceRangeCount to $outOfGeoFenceRangeCount');
              }
            } else {
              // Match found - user is still onsite, reset counter
              await _storageService.saveInt('outOfGeoFenceRangeCount', 0);
              print('SummaryViewModel: User still onsite, reset counter to 0');
            }
          } catch (e) {
            print('SummaryViewModel: Error parsing lastCheckOUTAgent: $e');
            // If parsing fails, treat as if no agents found and increment counter
            int outOfGeoFenceRangeCount = _storageService.getInt('outOfGeoFenceRangeCount') ?? 0;
            if (outOfGeoFenceRangeCount > 3) {
              await _storageService.saveInt('outOfGeoFenceRangeCount', 0);
              await _performCheckOut(
                username: username!,
                currentCheckedInAgent: currentCheckedInAgent,
                visitId: userStatus['current_checked_in_visit_id']?.toString() ?? '',
              );
            } else {
              outOfGeoFenceRangeCount++;
              await _storageService.saveInt('outOfGeoFenceRangeCount', outOfGeoFenceRangeCount);
            }
          }
        } else {
          print('SummaryViewModel: lastCheckOUTAgent not found in SharedPreferences - checkout search may not have run yet');
        }
      } else {
        // User is not checked in - reset counter
        await _storageService.saveInt('outOfGeoFenceRangeCount', 0);
        print('SummaryViewModel: User is not checked in, reset counter to 0');
      }
      
      print('SummaryViewModel: User check-in status updated, toggle state will reflect current status');
    } catch (e) {
      print('SummaryViewModel: Error in updateUserCheckInStatus: $e');
    }
  }

  /// Validate check-in conditions before performing check-in
  /// Returns error message if conditions are not met, null if all conditions pass
  Future<String?> _validateCheckInConditions() async {
    try {
      print('SummaryViewModel: Validating check-in conditions');
      
      // Get lastPlaceViewedID from SharedPreferences
      final lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        print('SummaryViewModel: lastPlaceViewedID not found');
        return 'No agent selected';
      }

      // Extract agent number (part before the colon)
      String currentAgentOSISNum;
      if (lastPlaceViewedID.contains(':')) {
        currentAgentOSISNum = lastPlaceViewedID.split(':').first;
      } else {
        currentAgentOSISNum = lastPlaceViewedID.trim();
      }

      if (currentAgentOSISNum.isEmpty) {
        print('SummaryViewModel: Could not extract agent number');
        return 'Invalid agent number';
      }

      print('SummaryViewModel: Current agent OSIS number: $currentAgentOSISNum');

      // Get username and password
      final username = _authLocalDataSource.getLoginUsername();
      final password = _authLocalDataSource.getPassword();

      if (username == null || username.isEmpty || password == null || password.isEmpty) {
        print('SummaryViewModel: Username or password not found');
        return 'Authentication credentials not found';
      }

      // Get marketing rep check status
      final userStatus = await _checkInRemoteDataSource.getMarketingRepCheckStatus(
        username: username,
        password: password,
      );

      // Save user data to SharedPreferences
      final userDataJson = jsonEncode(userStatus);
      await _authLocalDataSource.saveUserData(userDataJson);

      final currentCheckedInAgent = userStatus['current_checked_in_agent']?.toString() ?? '';
      final lastCheckedOutAgent = userStatus['last_checked_out_agent']?.toString() ?? '';

      print('SummaryViewModel: Current checked in agent: $currentCheckedInAgent');
      print('SummaryViewModel: Last checked out agent: $lastCheckedOutAgent');

      // Condition 1: current_checked_in_agent should be empty
      if (currentCheckedInAgent.isNotEmpty) {
        print('SummaryViewModel: User is already checked in at agent: $currentCheckedInAgent');
        return 'Already checked in at another agent';
      }

      // Condition 2: User should be within 250 meters radius (lastClosestAgent)
      final lastClosestAgentJson = _storageService.getString('lastClosestAgent');
      if (lastClosestAgentJson == null || lastClosestAgentJson.isEmpty) {
        print('SummaryViewModel: lastClosestAgent not found');
        return 'Not within 250 meters radius of any agent';
      }

      // Parse the AgentSearchResponseModel structure
      final lastClosestAgentData = jsonDecode(lastClosestAgentJson) as Map<String, dynamic>;
      final agentsList = lastClosestAgentData['agents'] as List<dynamic>? ?? [];

      if (agentsList.isEmpty) {
        print('SummaryViewModel: No agents in lastClosestAgent');
        return 'Not within 250 meters radius of any agent';
      }

      // Check if current agent is in the closest agents list
      bool foundAgent = false;
      Map<String, dynamic>? targetAgent;

      for (final agent in agentsList) {
        if (agent is Map<String, dynamic>) {
          // AgentMapModel uses 'agent_number' field (snake_case in JSON)
          final agentNumber = agent['agent_number']?.toString() ?? '';
          if (agentNumber == currentAgentOSISNum) {
            foundAgent = true;
            targetAgent = agent;
            break;
          }
        }
      }

      if (!foundAgent || targetAgent == null) {
        print('SummaryViewModel: Current agent not in closest agents list');
        return 'Not within 250 meters radius of this agent';
      }

      // Condition 3: last_checked_out_agent should be different from current agent
      if (lastCheckedOutAgent == currentAgentOSISNum) {
        // print('SummaryViewModel: Last checked out agent is same as current agent');
        // return 'Cannot check in to the same agent you just checked out from';
      }

      // All conditions met
      print('SummaryViewModel: All check-in conditions validated successfully');
      return null; // No error, all conditions pass
    } catch (e) {
      print('SummaryViewModel: Error validating check-in conditions: $e');
      return 'Check-in validation failed: $e';
    }
  }

  /// Perform the actual check-in API call
  Future<void> _performCheckIn({
    required String username,
    required String agentNumber,
    required String agentName,
    bool updateLabel = false,
  }) async {
    try {
      print('SummaryViewModel: Performing check-in at $agentName ($agentNumber)');

      // Get today's date and time
      final now = DateTime.now();
      final checkinDate = DateHelper.formatDateForApi(now); // YYYYMMDD
      // Format: HHmmssSS (HH=hours, mm=minutes, ss=seconds, SS=milliseconds as 2 digits)
      // Example: '13160000' = 13:16:00.00
      final checkinTime = '${now.hour.toString().padLeft(2, '0')}${now.minute.toString().padLeft(2, '0')}${now.second.toString().padLeft(2, '0')}${(now.millisecond ~/ 10).toString().padLeft(2, '0')}'; // HHMMSSSS

      // Get visit ID from call plan if available
      final visitIDForAgent = _callPlanHelperService.getTodaysCallPlanVisitIDForAgent(agentNumber);
      
      String visitType;
      String? visitId;

      if (visitIDForAgent != '000') {
        // Agent is in call plan for today
        visitType = 'C';
        visitId = visitIDForAgent;
        print('SummaryViewModel: Agent is in call plan, visit_id: $visitId');
      } else {
        // Agent is not in call plan
        visitType = 'A';
        print('SummaryViewModel: Agent is not in call plan, using visit_type: A');
      }

      // Call check-in API
      final response = await _checkInRemoteDataSource.checkIn(
        username: username,
        agentNumber: agentNumber,
        checkinDate: checkinDate,
        checkinTime: checkinTime,
        visitType: visitType,
        visitId: visitId,
      );

      print('SummaryViewModel: Check-in API response: $response');

      // Check response status - API may return 'status', 'success', or 'error' field
      final status = response['status']?.toString() ?? response['success']?.toString();
      final errorMessage = response['message']?.toString() ?? response['error']?.toString();

      if (status == 'success' || (status == null && errorMessage == null)) {
        print('SummaryViewModel: Check-in successful!');
        
        // Save last check-in date time
        final checkedInDateTime = now.toIso8601String();
        await _storageService.saveString('lastCheckInDateTime', checkedInDateTime);

        // Refresh user status to update toggle state
        await updateUserCheckInStatus();

        // Refresh agent data to update UI
        await refreshAgentData();

        // Update UI
        notifyListeners();
      } else {
        final errorMsg = errorMessage ?? 'Check-in failed';
        print('SummaryViewModel: Check-in failed: $errorMsg');
        if (updateLabel && onCheckInError != null) {
          onCheckInError!(errorMsg);
        }
      }
    } catch (e) {
      print('SummaryViewModel: Error performing check-in: $e');
      if (updateLabel && onCheckInError != null) {
        onCheckInError!('Check-in failed: $e');
      }
    }
  }

  /// Get agent name for the checked-out agent
  /// Tries multiple sources: lastCheckOUTAgent list, cached agent data, or returns agent number as fallback
  Future<String> _getCheckedOutAgentName(String agentNumber) async {
    try {
      // First, try to find agent name from lastCheckOUTAgent list
      final lastCheckOUTAgentJson = _storageService.getString('lastCheckOUTAgent');
      if (lastCheckOUTAgentJson != null && lastCheckOUTAgentJson.isNotEmpty) {
        try {
          final lastCheckOUTAgentData = jsonDecode(lastCheckOUTAgentJson) as Map<String, dynamic>;
          final lastCheckOUTAgentList = lastCheckOUTAgentData['agents'] as List<dynamic>? ?? [];
          
          for (final agent in lastCheckOUTAgentList) {
            if (agent is Map<String, dynamic>) {
              final agentNum = agent['agent_number']?.toString() ?? '';
              if (agentNum == agentNumber) {
                // Found the agent in the list, get the name
                final agentName = agent['agent_name1']?.toString() ?? 
                                 agent['agent_name_1']?.toString() ?? 
                                 agent['AGENT_NAME1']?.toString() ?? 
                                 agent['name']?.toString() ?? '';
                if (agentName.isNotEmpty) {
                  print('SummaryViewModel: Found checked-out agent name from lastCheckOUTAgent: $agentName');
                  return agentName;
                }
              }
            }
          }
        } catch (e) {
          print('SummaryViewModel: Error parsing lastCheckOUTAgent for agent name: $e');
        }
      }
      
      // Second, try to get from cached agent access data if this is the currently viewed agent
      final lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey) ?? '';
      String currentAgentNumber = '';
      if (lastPlaceViewedID.contains(':')) {
        currentAgentNumber = lastPlaceViewedID.split(':').first;
      } else {
        currentAgentNumber = lastPlaceViewedID.trim();
      }
      
      // If the checked-out agent is the currently viewed agent, use cached name
      if (currentAgentNumber == agentNumber && _agentName.isNotEmpty) {
        print('SummaryViewModel: Using cached agent name for checked-out agent: $_agentName');
        return _agentName;
      }
      
      // Third, try to fetch from API (quick lookup)
      try {
        final agentData = await _remoteDataSource.fetchAgentAccessData(agentNumber: agentNumber);
        final agentName = agentData.agentName1 ?? '';
        if (agentName.isNotEmpty) {
          print('SummaryViewModel: Fetched checked-out agent name from API: $agentName');
          return agentName;
        }
      } catch (e) {
        print('SummaryViewModel: Error fetching agent name from API: $e');
      }
      
      // Fallback: return agent number
      print('SummaryViewModel: Could not find agent name, using agent number as fallback: $agentNumber');
      return 'Agent $agentNumber';
    } catch (e) {
      print('SummaryViewModel: Error getting checked-out agent name: $e');
      return 'Agent $agentNumber';
    }
  }

  /// Perform check-out API call
  /// Called automatically when user leaves agent location or manually when toggle is turned OFF
  Future<void> _performCheckOut({
    required String username,
    required String currentCheckedInAgent,
    required String visitId,
  }) async {
    try {
      print('SummaryViewModel: Performing check-out for agent: $currentCheckedInAgent, visitId: $visitId');

      // Get today's date and time
      final now = DateTime.now();
      final checkoutDate = DateHelper.formatDateForApi(now); // YYYYMMDD
      // Format: HHMMSSSS (HH=hours, mm=minutes, ss=seconds, SS=milliseconds as 2 digits)
      final checkoutTime = '${now.hour.toString().padLeft(2, '0')}'
          '${now.minute.toString().padLeft(2, '0')}'
          '${now.second.toString().padLeft(2, '0')}'
          '${(now.millisecond ~/ 10).toString().padLeft(2, '0')}'; // HHMMSSSS

      // Call check-out API
      final response = await _checkInRemoteDataSource.checkOut(
        username: username,
        agentNumber: currentCheckedInAgent,
        visitId: visitId,
        checkoutDate: checkoutDate,
        checkoutTime: checkoutTime,
      );

      print('SummaryViewModel: Check-out API response: $response');

      // Check response status
      final status = response['status']?.toString() ?? response['success']?.toString();
      final errorMessage = response['message']?.toString() ?? response['error']?.toString();

      if (status == 'success' || (status == null && errorMessage == null)) {
        print('SummaryViewModel: Check-out successful!');
        
        // Reset counter
        await _storageService.saveInt('outOfGeoFenceRangeCount', 0);
        
        // Refresh user status to update toggle state (this updates the toggle without full refresh)
        await updateUserCheckInStatus();
        
        // Update UI without full refresh (just update last visit and notify listeners)
        loadLastVisit();
        notifyListeners();
        
        // Get agent name for the checked-out agent (not the currently viewed agent)
        final checkedOutAgentName = await _getCheckedOutAgentName(currentCheckedInAgent);
        
        // Show success notification with checked-out agent name
        if (onCheckInSuccess != null) {
          onCheckInSuccess!('Checked out with $checkedOutAgentName');
        }
        print('SummaryViewModel: Check-out completed successfully with $checkedOutAgentName');
      } else {
        final errorMsg = errorMessage ?? 'Check-out failed';
        print('SummaryViewModel: Check-out failed: $errorMsg');
        if (onCheckInError != null) {
          onCheckInError!(errorMsg);
        }
      }
    } catch (e) {
      print('SummaryViewModel: Error performing check-out: $e');
      if (onCheckInError != null) {
        onCheckInError!('Check-out failed: $e');
      }
    }
  }

  /// Manual check-out (called when user turns toggle OFF)
  /// Performs check-out immediately without waiting for counter
  Future<void> manualCheckOut() async {
    try {
      print('SummaryViewModel: Manual check-out called');
      
      // Get username
      final username = _authLocalDataSource.getLoginUsername();
      if (username == null || username.isEmpty) {
        if (onCheckInError != null) {
          onCheckInError!('Authentication credentials not found');
        }
        return;
      }

      // Get current user status
      final userData = _userDataService.getUserData();
      if (userData == null || userData.currentCheckedInAgent == null || userData.currentCheckedInAgent!.isEmpty) {
        print('SummaryViewModel: User is not checked in, cannot check out');
        return;
      }

      // Get visit ID from user data
      final visitId = userData.currentCheckedInVisitId ?? '';
      if (visitId.isEmpty) {
        print('SummaryViewModel: Visit ID not found');
        if (onCheckInError != null) {
          onCheckInError!('Visit ID not found');
        }
        return;
      }

      // Perform check-out
      await _performCheckOut(
        username: username,
        currentCheckedInAgent: userData.currentCheckedInAgent!,
        visitId: visitId,
      );
    } catch (e) {
      print('SummaryViewModel: Error in manualCheckOut: $e');
      if (onCheckInError != null) {
        onCheckInError!('Check-out failed: $e');
      }
    }
  }

  /// Manual check-in (called from toggle button)
  /// Validates all conditions before performing check-in
  /// Shows error modal if any condition fails
  Future<void> manualCheckIn() async {
    try {
      print('SummaryViewModel: Manual check-in called');
      
      // First, validate all conditions
      final errorMessage = await _validateCheckInConditions();
      
      if (errorMessage != null) {
        // Conditions not met - show error and don't check in
        print('SummaryViewModel: Check-in conditions not met: $errorMessage');
        if (onCheckInError != null) {
          onCheckInError!(errorMessage);
        }
        return;
      }

      // All conditions met - proceed with check-in
      // Get lastPlaceViewedID and agent info
      final lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        if (onCheckInError != null) {
          onCheckInError!('No agent selected');
        }
        return;
      }

      // Extract agent number
      String currentAgentOSISNum;
      if (lastPlaceViewedID.contains(':')) {
        currentAgentOSISNum = lastPlaceViewedID.split(':').first;
      } else {
        currentAgentOSISNum = lastPlaceViewedID.trim();
      }

      // Get agent info from lastClosestAgent
      final lastClosestAgentJson = _storageService.getString('lastClosestAgent');
      if (lastClosestAgentJson == null || lastClosestAgentJson.isEmpty) {
        if (onCheckInError != null) {
          onCheckInError!('Agent information not found');
        }
        return;
      }

      final lastClosestAgentData = jsonDecode(lastClosestAgentJson) as Map<String, dynamic>;
      final agentsList = lastClosestAgentData['agents'] as List<dynamic>? ?? [];

      Map<String, dynamic>? targetAgent;
      for (final agent in agentsList) {
        if (agent is Map<String, dynamic>) {
          final agentNumber = agent['agent_number']?.toString() ?? '';
          if (agentNumber == currentAgentOSISNum) {
            targetAgent = agent;
            break;
          }
        }
      }

      if (targetAgent == null) {
        if (onCheckInError != null) {
          onCheckInError!('Agent information not found');
        }
        return;
      }

      // Get username and password (already validated in _validateCheckInConditions)
      final username = _authLocalDataSource.getLoginUsername();
      final password = _authLocalDataSource.getPassword();

      if (username == null || username.isEmpty || password == null || password.isEmpty) {
        if (onCheckInError != null) {
          onCheckInError!('Authentication credentials not found');
        }
        return;
      }

      // Perform check-in
      await _performCheckIn(
        username: username,
        agentNumber: currentAgentOSISNum,
        agentName: targetAgent['agent_name1']?.toString() ?? '',
        updateLabel: true,
      );
    } catch (e) {
      print('SummaryViewModel: Error in manualCheckIn: $e');
      if (onCheckInError != null) {
        onCheckInError!('Check-in failed: $e');
      }
    }
  }

  /// Get current check-in status
  bool get isCheckedIn {
    try {
      final userData = _userDataService.getUserData();
      if (userData == null) return false;

      final lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) return false;

      // Extract agent number
      String currentAgentOSISNum;
      if (lastPlaceViewedID.contains(':')) {
        currentAgentOSISNum = lastPlaceViewedID.split(':').first;
      } else {
        currentAgentOSISNum = lastPlaceViewedID.trim();
      }

      // Check if user is checked in to the current agent
      return userData.currentCheckedInAgent == currentAgentOSISNum;
    } catch (e) {
      print('SummaryViewModel: Error checking check-in status: $e');
      return false;
    }
  }

  /// Dispose resources
  @override
  void dispose() {
    // Stop auto check-in timer
    stopAutoCheckInTimer();
    // Clean up any resources if needed
    super.dispose();
  }
}
