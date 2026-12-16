import 'dart:convert';
import 'package:dash/data/models/agent_map_modal.dart';
import 'package:dash/presentation/widgets/agent_list_widget.dart';
import 'package:flutter/material.dart';
import 'package:dash/core/utils/date_helper.dart';
import 'package:dash/data/repositories/rep_stats_repository_impl.dart' as rep_stats_repo;
import 'package:dash/data/repositories/visit_stats_repository_impl.dart' as visit_stats_repo;
import 'package:dash/domain/entities/rep_stats_entity.dart';
import 'package:dash/domain/entities/visit_stats_entity.dart';
import 'package:dash/domain/usecases/get_rep_stats_usecase.dart';
import 'package:dash/domain/usecases/get_visit_stats_usecase.dart';
import 'base_view_model.dart';
import '../../core/services/location_service.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/user_data_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/server_state_service.dart';
import '../../core/services/dependency_injection.dart';
import '../../domain/usecases/search_agents_usecase.dart';
import '../../domain/entities/agent_entity.dart';
import '../../domain/entities/agent_search_result_entity.dart';
import '../../data/repositories/auth_repository_impl.dart';
import '../../domain/repositories/auth_repository.dart'; 
import '../../data/data_sources/local/agent_search_local_data_source.dart';
// import 'package:intl/intl.dart';
// import '../../data/models/agent_model.dart';
/// Home view model
class HomeViewModel extends BaseViewModel {

   final LocationService _locationService;
  final SearchAgentsUseCase _searchAgentsUseCase;
  final AgentSearchLocalDataSource _localDataSource;
  
  final GetVisitStatsUseCase _visitStatsUseCase;
  final GetRepStatsUseCase _repStatsUseCase;
  final UserDataService _userDataService;
  final StorageService _storageService;
  final DateHelper _dateHelper;
  final ServerStateService _serverStateService;

  static const String _recentlyViewedAgentsFLKey = 'recentlyViewedAgentsFL';
  static const String _recentlyViewedAgentsTXKey = 'recentlyViewedAgentsTX';
  
  List<AgentItem> _nearbyAgents = [];
  List<AgentItem> get nearbyAgents => _nearbyAgents;

  // Loading state for nearby agents API call
  bool _isLoadingNearbyAgents = false;
  bool get isLoadingNearbyAgents => _isLoadingNearbyAgents;

  // Manually set username for fallback
  final String _username = 'JERRYM';
  String get username => _userDataService.getLoginUsername() ?? _username;
  
  /// Get current state from ServerStateService
  String get _state => _serverStateService.getCurrentState();
  
  // Weekly visit data
  int _checkinWeekCount = 0;
  int get checkinWeekCount => _checkinWeekCount;
  
  // Monthly visit data
  int _checkinMonthCount = 0;
  int get checkinMonthCount => _checkinMonthCount;
  
  // Loading state
  bool _isLoading = false;
  bool get isLoading => _isLoading;
  
  // Color states (store as strings for now)
  String _weeklyVisitsColor = '';
  String get weeklyVisitsColor => _weeklyVisitsColor;
  
  String _monthlyVisitsColor = '';
  String get monthlyVisitsColor => _monthlyVisitsColor;
  
  // Rep Stats - KPI Cards
  String _agencyCount = '0';
  String get agencyCount => _agencyCount;
  
  String _officeCount = '0';
  String get officeCount => _officeCount;
  
  String _premiumVolume = '0';
  String get premiumVolume => _premiumVolume;
  
  // Rep Stats - Monthly Metrics
  String _monthlyNewBusinessApp = '0';
  String get monthlyNewBusinessApp => _monthlyNewBusinessApp;
  String _monthlyNewBusinessAppColor = '';
  String get monthlyNewBusinessAppColor => _monthlyNewBusinessAppColor;
  
  String _monthlyRequests = '0';
  String get monthlyRequests => _monthlyRequests;
  String _monthlyRequestsColor = '';
  String get monthlyRequestsColor => _monthlyRequestsColor;
  
  String _monthlyWrittenPremium = '0';
  String get monthlyWrittenPremium => _monthlyWrittenPremium;
  String _monthlyWrittenPremiumColor = '';
  String get monthlyWrittenPremiumColor => _monthlyWrittenPremiumColor;
  
  String _monthlyInforcePolicy = '0';
  String get monthlyInforcePolicy => _monthlyInforcePolicy;
  String _monthlyInforcePolicyColor = '';
  String get monthlyInforcePolicyColor => _monthlyInforcePolicyColor;
  
  String _monthlyLossRatio = '0';
  String get monthlyLossRatio => _monthlyLossRatio;
  String _monthlyLossRatioColor = '';
  String get monthlyLossRatioColor => _monthlyLossRatioColor;
  
  String _monthlyPenetration = '0';
  String get monthlyPenetration => _monthlyPenetration;
  String _monthlyPenetrationColor = '';
  String get monthlyPenetrationColor => _monthlyPenetrationColor;
  
  // Rep Stats - YTD Metrics
  String _ytdNewBusinessApp = '0';
  String get ytdNewBusinessApp => _ytdNewBusinessApp;
  String _ytdNewBusinessAppColor = '';
  String get ytdNewBusinessAppColor => _ytdNewBusinessAppColor;
  
  String _ytdRequests = '0';
  String get ytdRequests => _ytdRequests;
  String _ytdRequestsColor = '';
  String get ytdRequestsColor => _ytdRequestsColor;
  
  String _ytdWrittenPremium = '0';
  String get ytdWrittenPremium => _ytdWrittenPremium;
  String _ytdWrittenPremiumColor = '';
  String get ytdWrittenPremiumColor => _ytdWrittenPremiumColor;
  
  String _ytdInforcePolicy = '0';
  String get ytdInforcePolicy => _ytdInforcePolicy;
  String _ytdInforcePolicyColor = '';
  String get ytdInforcePolicyColor => _ytdInforcePolicyColor;
  
  String _ytdLossRatio = '0';
  String get ytdLossRatio => _ytdLossRatio;
  String _ytdLossRatioColor = '';
  String get ytdLossRatioColor => _ytdLossRatioColor;
  
  String _ytdPenetration = '0';
  String get ytdPenetration => _ytdPenetration;
  String _ytdPenetrationColor = '';
  String get ytdPenetrationColor => _ytdPenetrationColor;
  
  // Rep Stats - ITD Metrics
  String _itdNewBusinessApp = '0';
  String get itdNewBusinessApp => _itdNewBusinessApp;
  String _itdNewBusinessAppColor = '';
  String get itdNewBusinessAppColor => _itdNewBusinessAppColor;
  
  String _itdRequests = '0';
  String get itdRequests => _itdRequests;
  String _itdRequestsColor = '';
  String get itdRequestsColor => _itdRequestsColor;
  
  String _itdWrittenPremium = '0';
  String get itdWrittenPremium => _itdWrittenPremium;
  String _itdWrittenPremiumColor = '';
  String get itdWrittenPremiumColor => _itdWrittenPremiumColor;
  
  String _itdInforcePolicy = '0';
  String get itdInforcePolicy => _itdInforcePolicy;
  String _itdInforcePolicyColor = '';
  String get itdInforcePolicyColor => _itdInforcePolicyColor;
  
  String _itdLossRatio = '0';
  String get itdLossRatio => _itdLossRatio;
  String _itdLossRatioColor = '';
  String get itdLossRatioColor => _itdLossRatioColor;
  
  String _itdPenetration = '0';
  String get itdPenetration => _itdPenetration;
  String _itdPenetrationColor = '';
  String get itdPenetrationColor => _itdPenetrationColor;
  
  // Report date for "as of" label
  String _reportDate = '';
  String get reportDate => _reportDate;
  
  HomeViewModel(
    this._visitStatsUseCase,
    this._repStatsUseCase,
    this._locationService,
    this._searchAgentsUseCase,
    this._localDataSource,
    this._userDataService,
    this._storageService,
    this._dateHelper,
  ) : _serverStateService = getIt<ServerStateService>();

  /// Call this function when the screen loads
  /// Set forceReinit to true when server switches to force fresh API calls
  Future<void> onScreenLoad({bool forceReinit = false}) async {
    await Future.wait([
      getGoalsVisits(),
      getRepStats(),
      initializeLocationAndSearchAgents(forceReinit: forceReinit), // Agent search APIs (includes loadAgentsFromLocalStorage)
    ]);
    // Note: loadAgentsFromLocalStorage() is already called inside initializeLocationAndSearchAgents()
  }

  /// Fetch goals and visits data from API
  Future<void> getGoalsVisits() async {
    try {
      final currentState = _state;
      _isLoading = true;
      notifyListeners();
      
      // Get username from SharedPreferences
      final currentUsername = username;
      if (currentUsername.isEmpty) {
        print('Error: Username not found in SharedPreferences');
        _isLoading = false;
        notifyListeners();
        return;
      }
      
      // Get date ranges
      // Weekly: start of week to today
      final startOfWeek = DateHelper.getStartOfWeekFormatted();
      final today = DateHelper.getTodayFormatted();
      
      // Monthly: start of month to today
      final startOfMonth = DateHelper.getStartOfMonthFormatted();
      
      // Fetch weekly and monthly data in parallel
      await Future.wait([
        _fetchWeeklyVisits(currentUsername, startOfWeek, today),
        _fetchMonthlyVisits(currentUsername, startOfMonth, today),
      ]);
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      print('Error in getGoalsVisits: $e');
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Fetch weekly visits data
  Future<void> _fetchWeeklyVisits(String username, String startDate, String endDate) async {
    try {
      
      final result = await _visitStatsUseCase.call(
        username: username,
        startDate: startDate,
        endDate: endDate,
      );

      if (result is visit_stats_repo.Right<dynamic, VisitStatsEntity>) {
        final entity =
            (result as visit_stats_repo.Right<dynamic, VisitStatsEntity>).value;
        _checkinWeekCount = entity.visitsCompleted;

        _weeklyVisitsColor = _calculateWeeklyColor(_checkinWeekCount);

        notifyListeners();
      } else if (result is visit_stats_repo.Left<dynamic, VisitStatsEntity>) {
        final error =
            (result as visit_stats_repo.Left<dynamic, VisitStatsEntity>).value;
      }
      
    } catch (e) {
      rethrow;
    }
  }

  /// Fetch monthly visits data
  Future<void> _fetchMonthlyVisits(String username, String startDate, String endDate) async {
    try {
      
      final result = await _visitStatsUseCase.call(
        username: username,
        startDate: startDate,
        endDate: endDate,
      );

      if (result is visit_stats_repo.Right<dynamic, VisitStatsEntity>) {
        final entity =
            (result as visit_stats_repo.Right<dynamic, VisitStatsEntity>).value;
        _checkinMonthCount = entity.visitsCompleted;

        _monthlyVisitsColor = _calculateMonthlyColor(_checkinMonthCount);

        notifyListeners();
      } else if (result is visit_stats_repo.Left<dynamic, VisitStatsEntity>) {
        final error =
            (result as visit_stats_repo.Left<dynamic, VisitStatsEntity>).value;
      }
      
    } catch (e) {
      rethrow;
    }
  }

  /// Calculate color for weekly visits based on thresholds
  /// TODO: Replace with actual threshold values
  String _calculateWeeklyColor(int count) {
    const thresholdGreen = 10;   // Replace with actual value
    const thresholdYellow = 7;   // Replace with actual value
    const thresholdOrange = 4;   // Replace with actual value
    
    if (count >= thresholdGreen) {
      return 'GREEN';
    } else if (count >= thresholdYellow) {
      return 'YELLOW';
    } else if (count >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  /// Calculate color for monthly visits based on thresholds
  /// TODO: Replace with actual threshold values
  String _calculateMonthlyColor(int count) {
    const thresholdGreen = 40;   // Replace with actual value
    const thresholdYellow = 30;  // Replace with actual value
    const thresholdOrange = 20;  // Replace with actual value
    
    if (count >= thresholdGreen) {
      return 'GREEN';
    } else if (count >= thresholdYellow) {
      return 'YELLOW';
    } else if (count >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  /// Fetch rep stats data from API
  Future<void> getRepStats() async {
    try {
      // final now = DateTime.now();
      _reportDate = _dateHelper.getPreviousMonthDate();
      notifyListeners();
      
      // Get report date - using hardcoded value for now as per Titanium code
      // TODO: This needs to be retrieved from a server/api
      // final reportDate = '202209';
      final reportDate = _dateHelper.getPreviousMonthDate();
      final storedUsername = _userDataService.getLoginUsername();
      final username = (storedUsername ?? _username).toLowerCase();
      
      // Exception for Adam or David to test as JerryM (from Titanium code)
      final actualUsername = (username == 'aarmstrong' || username == 'davids') 
          ? 'jerrym'
          : username;
      
      final result = await _repStatsUseCase.call(
        username: actualUsername,
        state: _state,
        rptDate: reportDate,
      );

      if (result is rep_stats_repo.Right<dynamic, RepStatsEntity>) {
        final entity =
            (result as rep_stats_repo.Right<dynamic, RepStatsEntity>).value;


        // Check if response is empty: {"success": []}
        final isEmptyResponse = entity.rawData.containsKey('success') &&
            entity.rawData['success'] is List &&
            (entity.rawData['success'] as List).isEmpty;

        if (entity.data != null && !isEmptyResponse) {
          _processRepStatsData(entity.data!);
        } else {
          _resetRepStatsData();
        }

        notifyListeners();
      } else if (result is rep_stats_repo.Left<dynamic, RepStatsEntity>) {
        final error =
            (result as rep_stats_repo.Left<dynamic, RepStatsEntity>).value;
      }
      
    } catch (e) {
      // Don't rethrow - allow other data to load
    }
  }

  /// Reset all rep stats data to empty/zero values
  void _resetRepStatsData() {
    // Top Header KPIs
    _agencyCount = '0';
    _officeCount = '0';
    _premiumVolume = '0';
    
    // Monthly metrics
    _monthlyNewBusinessApp = '0';
    _monthlyNewBusinessAppColor = '';
    _monthlyRequests = '0';
    _monthlyRequestsColor = '';
    _monthlyWrittenPremium = '0';
    _monthlyWrittenPremiumColor = '';
    _monthlyInforcePolicy = '0';
    _monthlyInforcePolicyColor = '';
    _monthlyLossRatio = '0';
    _monthlyLossRatioColor = '';
    _monthlyPenetration = '0';
    _monthlyPenetrationColor = '';
    
    // YTD metrics
    _ytdNewBusinessApp = '0';
    _ytdNewBusinessAppColor = '';
    _ytdRequests = '0';
    _ytdRequestsColor = '';
    _ytdWrittenPremium = '0';
    _ytdWrittenPremiumColor = '';
    _ytdInforcePolicy = '0';
    _ytdInforcePolicyColor = '';
    _ytdLossRatio = '0';
    _ytdLossRatioColor = '';
    _ytdPenetration = '0';
    _ytdPenetrationColor = '';
    
    // ITD metrics
    _itdNewBusinessApp = '0';
    _itdNewBusinessAppColor = '';
    _itdRequests = '0';
    _itdRequestsColor = '';
    _itdWrittenPremium = '0';
    _itdWrittenPremiumColor = '';
    _itdInforcePolicy = '0';
    _itdInforcePolicyColor = '';
    _itdLossRatio = '0';
    _itdLossRatioColor = '';
    _itdPenetration = '0';
    _itdPenetrationColor = '';
    
  }

  /// Process rep stats data and calculate all metrics
  void _processRepStatsData(RepStatsDataEntity data) {
    // Top Header KPIs
    _agencyCount = data.agencyCount ?? '0';
    _officeCount = data.officeCount ?? '0';
    _premiumVolume = _formatKpi(data.wpYtd ?? 0);
    
    // Set report date (using current date for now, should come from API)
    // final now = DateTime.now();
    _reportDate = _dateHelper.getPreviousMonthDate();
    
    // Process Monthly metrics
    _processMonthlyMetrics(data);
    
    // Process YTD metrics
    _processYTDMetrics(data);
    
    // Process ITD metrics
    _processITDMetrics(data);
  }

  /// Process Monthly metrics
  void _processMonthlyMetrics(RepStatsDataEntity data) {
    // PIF (Inforce Policy)
    final pifMtd = data.pifMtd ?? 0;
    _monthlyInforcePolicy = _formatKpi(pifMtd);
    _monthlyInforcePolicyColor = _calculatePifColor(data.pifMtd ?? 0, data.pifMtdDeltaD ?? 0);
    
    // New Business Apps
    final nbcMtd = data.nbcMtd ?? 0;
    _monthlyNewBusinessApp = _formatKpi(nbcMtd);
    _monthlyNewBusinessAppColor = _calculateNbColor(data.nbcMtd ?? 0, data.nbcMtdDeltaD ?? 0);
    
    // Loss Ratio
    final lossRatio = _calculateLossRatio(data.ilMtd ?? 0, data.epMtd ?? 0);
    _monthlyLossRatio = lossRatio.toString();
    _monthlyLossRatioColor = _calculateLossRatioColorString(lossRatio);
    
    // Requotes (Requests)
    final rqcMtd = data.rqcMtd ?? 0;
    _monthlyRequests = _formatKpi(rqcMtd);
    _monthlyRequestsColor = _calculateRqcColor(data.rqcMtd ?? 0, data.rqcMtdDeltaD ?? 0);
    
    // Written Premium
    final wpMtd = data.wpMtd ?? 0;
    _monthlyWrittenPremium = _formatKpi(wpMtd);
    _monthlyWrittenPremiumColor = _calculateWpColor(data.wpMtd ?? 0, data.wpMtdDeltaD ?? 0);
    
    // Penetration (not in API response, set to 0 for now)
    _monthlyPenetration = '0';
    _monthlyPenetrationColor = '';
  }

  /// Process YTD metrics
  void _processYTDMetrics(RepStatsDataEntity data) {
    // PIF (Inforce Policy) - Use PIF_MTD for YTD (same as Titanium code, API only provides PIF_MTD)
    final pifYtd = data.pifMtd ?? 0;
    _ytdInforcePolicy = _formatKpi(pifYtd);
    _ytdInforcePolicyColor = _calculatePifColor(data.pifMtd ?? 0, data.pifMtdDeltaD ?? 0);
    
    // New Business Apps
    final nbcYtd = data.nbcYtd ?? 0;
    _ytdNewBusinessApp = _formatKpi(nbcYtd);
    _ytdNewBusinessAppColor = _calculateNbColor(data.nbcYtd ?? 0, data.nbcYtdDeltaD ?? 0);
    
    // Loss Ratio
    final lossRatio = _calculateLossRatio(data.ilYtd ?? 0, data.epYtd ?? 0);
    _ytdLossRatio = lossRatio.toString();
    _ytdLossRatioColor = _calculateLossRatioColorString(lossRatio);
    
    // Requotes (Requests)
    final rqcYtd = data.rqcYtd ?? 0;
    _ytdRequests = _formatKpi(rqcYtd);
    _ytdRequestsColor = _calculateRqcColor(data.rqcYtd ?? 0, data.rqcYtdDeltaD ?? 0);
    
    // Written Premium
    final wpYtd = data.wpYtd ?? 0;
    _ytdWrittenPremium = _formatKpi(wpYtd);
    _ytdWrittenPremiumColor = _calculateWpColor(data.wpYtd ?? 0, data.wpYtdDeltaD ?? 0);
    
    // Penetration (not in API response, set to 0 for now)
    _ytdPenetration = '0';
    _ytdPenetrationColor = '';
  }

  /// Process ITD metrics
  void _processITDMetrics(RepStatsDataEntity data) {
    // PIF (Inforce Policy) - Use PIF_MTD for ITD (same as Titanium code, API only provides PIF_MTD)
    final pifItd = data.pifMtd ?? 0;
    _itdInforcePolicy = _formatKpi(pifItd);
    _itdInforcePolicyColor = _calculatePifColor(data.pifMtd ?? 0, data.pifMtdDeltaD ?? 0);
    
    // New Business Apps
    final nbcItd = data.nbcItd ?? 0;
    _itdNewBusinessApp = _formatKpi(nbcItd);
    _itdNewBusinessAppColor = _calculateNbColor(data.nbcItd ?? 0, data.nbcItdDeltaD ?? 0);
    
    // Loss Ratio
    final lossRatio = _calculateLossRatio(data.ilItd ?? 0, data.epItd ?? 0);
    _itdLossRatio = lossRatio.toString();
    _itdLossRatioColor = _calculateLossRatioColorString(lossRatio);
    
    // Requotes (Requests)
    final rqcItd = data.rqcItd ?? 0;
    _itdRequests = _formatKpi(rqcItd);
    _itdRequestsColor = _calculateRqcColor(data.rqcItd ?? 0, data.rqcItdDeltaD ?? 0);
    
    // Written Premium
    final wpItd = data.wpItd ?? 0;
    _itdWrittenPremium = _formatKpi(wpItd);
    // Note: Titanium code uses WP_ITD_DELTA_D / P_ITD, but we'll use WP_ITD_DELTA_D / WP_ITD
    _itdWrittenPremiumColor = _calculateWpColor(data.wpItd ?? 0, data.wpItdDeltaD ?? 0);
    
    // Penetration (not in API response, set to 0 for now)
    _itdPenetration = '0';
    _itdPenetrationColor = '';
  }

  /// Calculate percentage change and return color string
  String _calculatePifColor(double value, double delta) {
    final change = _calculatePercentageChange(value, delta);
    // TODO: Replace with actual threshold values
    const thresholdGreen = 5;
    const thresholdYellow = 0;
    const thresholdOrange = -5;
    
    if (change >= thresholdGreen) {
      return 'GREEN';
    } else if (change >= thresholdYellow) {
      return 'YELLOW';
    } else if (change >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  String _calculateNbColor(double value, double delta) {
    final change = _calculatePercentageChange(value, delta);
    // TODO: Replace with actual threshold values
    const thresholdGreen = 5;
    const thresholdYellow = 0;
    const thresholdOrange = -5;
    
    if (change >= thresholdGreen) {
      return 'GREEN';
    } else if (change >= thresholdYellow) {
      return 'YELLOW';
    } else if (change >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  String _calculateRqcColor(double value, double delta) {
    final change = _calculatePercentageChange(value, delta);
    // TODO: Replace with actual threshold values
    const thresholdGreen = 5;
    const thresholdYellow = 0;
    const thresholdOrange = -5;
    
    if (change >= thresholdGreen) {
      return 'GREEN';
    } else if (change >= thresholdYellow) {
      return 'YELLOW';
    } else if (change >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  String _calculateWpColor(double value, double delta) {
    final change = _calculatePercentageChange(value, delta);
    // TODO: Replace with actual threshold values
    const thresholdGreen = 5;
    const thresholdYellow = 0;
    const thresholdOrange = -5;
    
    if (change >= thresholdGreen) {
      return 'GREEN';
    } else if (change >= thresholdYellow) {
      return 'YELLOW';
    } else if (change >= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  String _calculateLossRatioColorString(int lossRatio) {
    // TODO: Replace with actual threshold values
    const thresholdGreen = 50;
    const thresholdYellow = 70;
    const thresholdOrange = 90;
    
    if (lossRatio <= thresholdGreen) {
      return 'GREEN';
    } else if (lossRatio <= thresholdYellow) {
      return 'YELLOW';
    } else if (lossRatio <= thresholdOrange) {
      return 'ORANGE';
    } else {
      return 'RED';
    }
  }

  /// Calculate percentage change, handling edge cases
  int _calculatePercentageChange(double value, double delta) {
    // Account for 0.00001 variance
    if ((delta - 0.00001).abs() < 0.0001 && (value - 0.00001).abs() < 0.0001) {
      return 0;
    }
    
    if (value == 0 || value.abs() < 0.0001) {
      return 0;
    }
    
    final change = ((delta / value) * 100).round();
    
    // Cap at 999 and -999
    if (change >= 999) {
      return 999;
    } else if (change <= -999) {
      return -999;
    }
    
    return change;
  }

  /// Calculate loss ratio percentage
  int _calculateLossRatio(double incurredLoss, double earnedPremium) {
    if (earnedPremium == 0 || earnedPremium.abs() < 0.0001) {
      return 0;
    }
    
    // Account for 0.00001 variance
    if ((incurredLoss - 0.00001).abs() < 0.0001) {
      return 0;
    }
    
    final ratio = ((incurredLoss / earnedPremium) * 100).round();
    
    // Cap at 999 and -999
    if (ratio >= 999) {
      return 999;
    } else if (ratio <= -999) {
      return -999;
    }
    
    return ratio;
  }

  /// Format number for KPI display (matches Titanium kpi function)
  String _formatKpi(double value) {
    if (value.isNaN || value.abs() < 0.0001) {
      return '0';
    }
    
    final num = value.abs();
    final sign = value < 0 ? '-' : '';
    
    if (num >= 1000000000) {
      // Billions
      return '$sign${(num / 1000000000).toStringAsFixed(1)}B';
    } else if (num >= 1000000) {
      // Millions
      return '$sign${(num / 1000000).toStringAsFixed(1)}M';
    } else if (num >= 1000) {
      // Thousands
      return '$sign${(num / 1000).toStringAsFixed(1)}K';
    } else {
      return '$sign${num.toStringAsFixed(0)}';
    }
  }

  void showImplementationComingSoonToast(BuildContext context) {
    final messenger = ScaffoldMessenger.of(context);
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      const SnackBar(
        backgroundColor: Colors.red,
        content: Text('Implementation Coming Soon!'),
        duration: Duration(seconds: 2),
        behavior: SnackBarBehavior.fixed,
      ),
    );
  }

  bool _nearbyAgentsManualRefreshInProgress = false;

  /// User-triggered refresh: new GPS (when available), both agent searches, reload list.
  Future<void> refreshNearbyAgentsManually() async {
    if (_nearbyAgentsManualRefreshInProgress) return;
    _nearbyAgentsManualRefreshInProgress = true;
    _isLoadingNearbyAgents = true;
    notifyListeners();
    try {
      clearError();
      final ok = await _locationService.refreshLocationAndSearchAgents();
      await loadAgentsFromLocalStorage();
      if (!ok) {
        setError(
          'Unable to refresh agents: location unavailable. Enable location or try again.',
        );
      }
    } catch (e) {
      setError('Failed to refresh nearby agents: $e');
      await loadAgentsFromLocalStorage();
    } finally {
      _nearbyAgentsManualRefreshInProgress = false;
      notifyListeners();
    }
  }

  Future<void> initializeLocationAndSearchAgents({bool forceReinit = false}) async {
    try {
      setLoading(true);
      _isLoadingNearbyAgents = true;
      notifyListeners();
      clearError();

      // Register callback to reload agents when LocationService updates them (every 4 minutes)
      _locationService.setOnAgentsUpdatedCallback(() {
        loadAgentsFromLocalStorage();
      });

      // If force reinit, trigger fresh agent searches without restarting the 247s timer
      if (forceReinit) {
        _locationService.resetInitialization();
        // Trigger agent search for current location with new server's base URL
        // This doesn't restart the 247s timer, just does a fresh search
        await _locationService.searchAgentsForCurrentLocation();
      } else {
        // Normal initialization - will start the 247s timer if not already running
        await _locationService.initializeLocation(forceReinit: false);
      }

      // Wait a moment for location to be saved and agent searches to complete
      await Future.delayed(const Duration(milliseconds: 500));

      // LocationService.initializeLocation() already made both 250m and 1200m searches
      // and saved results to SharedPreferences, so we just need to load them
      await loadAgentsFromLocalStorage();
      
      // Loading state is already set in loadAgentsFromLocalStorage() (false if agents found or empty)
      setLoading(false);
      notifyListeners();
    } catch (e) {
      setError('Failed to initialize location and search agents: $e');
      setLoading(false);
      _isLoadingNearbyAgents = false;
      notifyListeners();
    }
  }

  /// Load agents from local storage and convert to AgentItem list
  Future<void> loadAgentsFromLocalStorage() async {
    try {
      final savedAgentsResponse = _localDataSource.getLastAgentSearchResults();

      if (savedAgentsResponse != null &&
          savedAgentsResponse.agents.isNotEmpty) {
        _nearbyAgents = savedAgentsResponse.agents
            .map((agent) => _convertAgentModelToItem(agent))
            .toList();
        _isLoadingNearbyAgents = false;
      } else {
        // No agents found - clear the list and stop loading
        _nearbyAgents = [];
        _isLoadingNearbyAgents = false;
      }

      // Notify listeners to update UI
      notifyListeners();
    } catch (e) {
      _nearbyAgents = [];
      _isLoadingNearbyAgents = false;
      setError('Failed to load agents: $e');
      notifyListeners();
    }
  }

  /// Convert AgentEntity to AgentItem with color coding based on status
  AgentItem _convertAgentEntityToItem(AgentEntity agent) {
    // Determine color based on agent_current_status
    Color statusColor;
    final status = agent.agentCurrentStatus ?? '';

    if (status == 'C') {
      statusColor = AppColors.agentStatusCancelled;
    } else if (status == 'S') {
      statusColor = AppColors.agentStatusSuspended;
    } else {
      statusColor = AppColors.agentStatusActive;
    }

    // Format agent number with #
    final agentNumber = '#${agent.agentNumber}';

    // Use agent_name1 as name, agent_city as location
    return AgentItem(
      name: agent.agentName1,
      location: agent.agentCity ?? '',
      id: agentNumber,
      statusColor: statusColor,
    );
  }

  /// Convert AgentModel to AgentItem with color coding based on status
  /// (Used when loading from local storage)
  AgentItem _convertAgentModelToItem(AgentMapModel agent) {
    // Determine color based on agent_current_status
    Color statusColor;
    final status = agent.agentCurrentStatus ?? '';

    if (status == 'C') {
      statusColor = AppColors.agentStatusCancelled;
    } else if (status == 'S') {
      statusColor = AppColors.agentStatusSuspended;
    } else {
      statusColor = AppColors.agentStatusActive;
    }

    // Format agent number with #
    final agentNumber = '#${agent.agentNumber}';

    // Use agent_name1 as name, agent_city as location
    return AgentItem(
      name: agent.agentName1,
      location: agent.agentCity ?? '',
      id: agentNumber,
      statusColor: statusColor,
    );
  }

  /// Refresh data when server state changes
  /// This method ensures all initialization APIs are called again with the new server's base URL and auth
  Future<void> refreshOnServerSwitch() async {
    // Immediately clear nearby agents to prevent showing old server's agents
    _nearbyAgents = [];
    _isLoadingNearbyAgents = true;
    notifyListeners(); // Update UI immediately to show loading state
    
    // Call saveRepCallPlanAsObject to fetch and store call plan data for the new server
    // This uses the new server's base URL automatically via ApiEndpoints
    final authRepository = getIt<AuthRepository>();
    authRepository.saveRepCallPlanAsObject().catchError((error) {
      print('HomeViewModel: Error saving call plan after server switch: $error');
    });
    
    // Call onScreenLoad with forceReinit=true to force all APIs to be called again
    await onScreenLoad(forceReinit: true);
  }

  /// Get recently viewed agents from SharedPreferences
  List<AgentItem> getRecentlyViewedAgents() {
    try {
      // Get state (FL or TX) from ServerStateService
      final state = _state;
      final recentlyViewedKey = state == 'FL' 
          ? _recentlyViewedAgentsFLKey 
          : _recentlyViewedAgentsTXKey;

      // Get previously saved array
      String? recentlyViewedAgentsJson = _storageService.getString(recentlyViewedKey);
      
      if (recentlyViewedAgentsJson == null || recentlyViewedAgentsJson.isEmpty) {
        print('getRecentlyViewedAgents: No recently viewed agents found for state=$state');
        return [];
      }

      // Parse JSON array
      final decoded = jsonDecode(recentlyViewedAgentsJson) as List<dynamic>;
      final recentlyViewedAgentsList = decoded
          .map((item) => item as Map<String, dynamic>)
          .toList();

      // Convert to AgentItem list
      final agentItems = recentlyViewedAgentsList.map((agent) {
        final agentName1 = agent['agent_name1'] as String? ?? '';
        final agentCity = agent['agent_city'] as String? ?? '';
        final agentCurrentStatus = agent['agent_current_status'] as String? ?? '';
        final agentNumber = agent['agent_number'] as String? ?? '';
        
        // Extract agent number (remove :XXXXXX suffix if present)
        String agentNumberDisplay = agentNumber;
        if (agentNumberDisplay.contains(':')) {
          agentNumberDisplay = agentNumberDisplay.split(':').first;
        }
        
        // Determine color based on agent_current_status
        Color statusColor;
        if (agentCurrentStatus == 'C') {
          statusColor = AppColors.agentStatusCancelled;
        } else if (agentCurrentStatus == 'S') {
          statusColor = AppColors.agentStatusSuspended;
        } else {
          statusColor = AppColors.agentStatusActive;
        }

        return AgentItem(
          name: agentName1,
          location: agentCity,
          id: '#$agentNumberDisplay',
          statusColor: statusColor,
        );
      }).toList();

      print('getRecentlyViewedAgents: Loaded ${agentItems.length} recently viewed agents for state=$state');
      return agentItems;
    } catch (e) {
      print('getRecentlyViewedAgents: Error - $e');
      return [];
    }
  }

}