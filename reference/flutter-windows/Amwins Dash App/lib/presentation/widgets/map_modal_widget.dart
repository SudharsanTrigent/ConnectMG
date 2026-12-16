import 'package:dash/data/models/agent_map_modal.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
// import 'package:geolocator/geolocator.dart';
import 'map_widget.dart';
import '../../core/services/dependency_injection.dart';
import '../../core/services/location_service.dart';
import '../../core/services/user_data_service.dart';
import '../../core/services/sms_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/constants/app_colors.dart';
import '../../data/data_sources/local/agent_search_local_data_source.dart';
// import '../../data/models/agent_model.dart';

/// Modal dialog widget for displaying map
/// Positioned to match the exact layout from the screenshot
class MapModalWidget {
  /// Show map modal dialog
  /// 
  /// Below lines are for my Refereneces to understand the structure [JOE ROSARIO FREDDY]
  /// 
  /// [context] - BuildContext to show the dialog
  /// [apiKey] - Google Maps API Key
  /// [latitude] - Optional latitude (if not provided, will use current location)
  /// [longitude] - Optional longitude (if not provided, will use current location)
  /// [chevronKey] - GlobalKey of the chevron button to position popover relative to it
  static Future<void> show({
    required BuildContext context,
    required String apiKey,
    double? latitude,
    double? longitude,
    GlobalKey? chevronKey,
  }) async {
    final screenSize = MediaQuery.of(context).size;
    
    // Fixed dimensions
    final modalWidth = 320.0;
    final modalHeight = 320.0;
    
    // Calculate position based on chevron button
    double leftPosition = screenSize.width * 0.25; // Fallback
    double topPosition = screenSize.height * 1.09; // Fallback
    
    if (chevronKey?.currentContext != null) {
      final RenderBox? renderBox = chevronKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final buttonPosition = renderBox.localToGlobal(Offset.zero);
        final buttonSize = renderBox.size;
        
        const spacing = 8.0;
        leftPosition = buttonPosition.dx + buttonSize.width + spacing;
        
        const verticalOffset = 0.0;
        topPosition = buttonPosition.dy + (buttonSize.height / 2) - (modalHeight / 2) + verticalOffset;
        
        // Ensure popover doesn't go off screen
        if (leftPosition + modalWidth > screenSize.width) {
          leftPosition = screenSize.width - modalWidth - 16;
        }
        if (topPosition < 0) {
          topPosition = 16;
        }
        if (topPosition + modalHeight > screenSize.height) {
          topPosition = screenSize.height - modalHeight - 16;
        }
      }
    }

    // Show modal immediately with loading state, then fetch location asynchronously
    return showDialog(
      context: context,
      barrierDismissible: true,
      barrierColor: Colors.black.withValues(alpha: 0),
      builder: (BuildContext context) {
        return _MapModalContent(
          apiKey: apiKey,
          initialLatitude: latitude,
          initialLongitude: longitude,
          modalWidth: modalWidth,
          modalHeight: modalHeight,
          leftPosition: leftPosition,
          topPosition: topPosition,
          chevronKey: chevronKey,
        );
      },
    );
  }
}

/// Internal widget that handles location fetching and map display
class _MapModalContent extends StatefulWidget {
  final String apiKey;
  final double? initialLatitude;
  final double? initialLongitude;
  final double modalWidth;
  final double modalHeight;
  final double leftPosition;
  final double topPosition;
  final GlobalKey? chevronKey;

  const _MapModalContent({
    required this.apiKey,
    this.initialLatitude,
    this.initialLongitude,
    required this.modalWidth,
    required this.modalHeight,
    required this.leftPosition,
    required this.topPosition,
    this.chevronKey,
  });

  @override
  State<_MapModalContent> createState() => _MapModalContentState();
}

class _MapModalContentState extends State<_MapModalContent> {
  double? _latitude;
  double? _longitude;
  bool _isLoadingLocation = true;
  List<AgentMapModel> _agents = [];
  String? _userName;
  late final SmsService _smsService;
  late final StorageService _storageService;

  @override
  void initState() {
    super.initState();
    _smsService = getIt<SmsService>();
    _storageService = getIt<StorageService>();
    _loadLocationAndAgents();
  }

  Future<void> _loadLocationAndAgents() async {
    print(' MapModalWidget: Loading location and agents for map modal...');
    
    // Get user name from UserDataService
    final userDataService = getIt<UserDataService>();
    _userName = userDataService.getFullName();
    print(' MapModalWidget: User name retrieved: $_userName');
    
    // Load agents from local storage (updated every 4 minutes)
    final localDataSource = getIt<AgentSearchLocalDataSource>();
    final savedAgentsResponse = localDataSource.getLastAgentSearchResults();
    
    if (savedAgentsResponse != null) {
      setState(() {
        _agents = savedAgentsResponse.agents;
      });
      print(' MapModalWidget: Loaded ${_agents.length} agents from SharedPreferences');
    } else {
      print(' MapModalWidget: No saved agents found in SharedPreferences');
    }
    
    print(' MapModalWidget: Reading location from SharedPreferences (updated every ~4 minutes)...');
    final locationService = getIt<LocationService>();
    
    // Step 1: Try to get saved location from SharedPreferences (fastest, most reliable)
    var savedLocation = await locationService.getSavedLocation();
    
    if (savedLocation != null) {
      // Use saved location from SharedPreferences (most recent, updated every ~4 minutes)
      print('🗺️ MapModalWidget: Using saved location from SharedPreferences - Lat: ${savedLocation.latitude}, Lng: ${savedLocation.longitude}');
      setState(() {
        _latitude = savedLocation.latitude;
        _longitude = savedLocation.longitude;
        _isLoadingLocation = false;
      });
      return;
    }
    
    // Step 2: If no saved location, try to get current position directly
    print(' MapModalWidget: No saved location found, attempting to get current position...');
    final currentPosition = await locationService.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.medium,
      timeLimit: 10,
    );
    
    if (currentPosition != null) {
      print('🗺️ MapModalWidget: Got current position - Lat: ${currentPosition.latitude}, Lng: ${currentPosition.longitude}');
      // Save it for future use
      await locationService.saveLocation(currentPosition.latitude, currentPosition.longitude);
      setState(() {
        _latitude = currentPosition.latitude;
        _longitude = currentPosition.longitude;
        _isLoadingLocation = false;
      });
      return;
    }
    
    // Step 3: If current position fails, try last known position
    print(' MapModalWidget: Current position unavailable, trying last known position...');
    final lastKnownPosition = await locationService.getLastKnownPosition();
    
    if (lastKnownPosition != null) {
      print('🗺️ MapModalWidget: Using last known position - Lat: ${lastKnownPosition.latitude}, Lng: ${lastKnownPosition.longitude}');
      // Save it for future use
      await locationService.saveLocation(lastKnownPosition.latitude, lastKnownPosition.longitude);
      setState(() {
        _latitude = lastKnownPosition.latitude;
        _longitude = lastKnownPosition.longitude;
        _isLoadingLocation = false;
      });
      return;
    }
    
    // Step 4: If provided location exists, use it
    if (widget.initialLatitude != null && widget.initialLongitude != null) {
      print(' MapModalWidget: No location available, using provided location - Lat: ${widget.initialLatitude}, Lng: ${widget.initialLongitude}');
      setState(() {
        _latitude = widget.initialLatitude;
        _longitude = widget.initialLongitude;
        _isLoadingLocation = false;
      });
      return;
    }
    
    // Step 5: Last resort - fallback to default (San Francisco) only if all methods fail
    print('⚠️ MapModalWidget: All location methods failed, using default (San Francisco)');
    setState(() {
      _latitude = 37.7749;
      _longitude = -122.4194;
      _isLoadingLocation = false;
    });
  }

  /// Handle SMS click from map info window
  Future<void> _handleSmsClick(
    BuildContext context,
    String agentName,
    String agentAddress,
    String? agentNumber,
  ) async {
    // Check if mobile number exists
    final mobileNumber = _storageService.getMobileNumber();
    if (!_smsService.isMobileNumberValid(mobileNumber)) {
      // Show notification instead of modal
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Please update your mobile number to get agent details'),
            duration: Duration(seconds: 2),
          ),
        );
      }
      return;
    }
    
    // Mobile number exists, send SMS
    await _sendAgentSms(context, agentName, agentAddress, agentNumber);
  }

  /// Send SMS with agent information
  Future<void> _sendAgentSms(
    BuildContext context,
    String agentName,
    String agentAddress,
    String? agentNumber,
  ) async {
    try {
      final success = await _smsService.sendAgentSms(
        agentName: agentName,
        agentAddress: agentAddress,
        agentNumber: agentNumber,
      );

      if (!mounted) return;

      if (success) {
        // Show success toast
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.success,
            content: Text('SMS sent successfully'),
            duration: Duration(seconds: 2),
          ),
        );
      } else {
        // Show error toast
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Failed to send SMS. Please try again.'),
            duration: Duration(seconds: 2),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.error,
            content: Text('Error sending SMS: ${e.toString()}'),
            duration: const Duration(seconds: 2),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    // Calculate arrow position relative to chevron button
    double arrowTop = widget.topPosition + (widget.modalHeight / 2);
    double arrowLeft = widget.leftPosition;
    
    if (widget.chevronKey?.currentContext != null) {
      final RenderBox? renderBox = widget.chevronKey!.currentContext!.findRenderObject() as RenderBox?;
      if (renderBox != null) {
        final buttonPosition = renderBox.localToGlobal(Offset.zero);
        final buttonSize = renderBox.size;
        // Arrow should point to the center of the chevron button
        arrowTop = buttonPosition.dy + (buttonSize.height / 2);
      }
    }
    
    return GestureDetector(
      onTap: () => Navigator.of(context).pop(),
      behavior: HitTestBehavior.opaque,
      child: Material(
        color: Colors.transparent,
        child: Stack(
          children: [
            // Arrow pointing to chevron button
            if (widget.chevronKey != null)
              Positioned(
                left: arrowLeft - 8,
                top: arrowTop - 8,
                child: CustomPaint(
                  size: const Size(16, 16),
                  painter: _ArrowPainter(),
                ),
              ),
            // Positioned modal to match exact screenshot layout
            Positioned(
              left: widget.leftPosition,
              top: widget.topPosition,
              child: GestureDetector(
                onTap: () {}, // Prevent tap from propagating to parent
                child: Container(
                  height: widget.modalHeight,
                  width: widget.modalWidth,
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: AppColors.surface,
                      width: 2.0,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.4),
                        blurRadius: 20,
                        offset: const Offset(0, 10),
                      ),
                    ],
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: _isLoadingLocation || _latitude == null || _longitude == null
                        ? const Center(
                            child: CircularProgressIndicator(),
                          )
                        : MapWidget(
                            apiKey: widget.apiKey,
                            defaultLatitude: _latitude!,
                            defaultLongitude: _longitude!,
                            defaultZoom: 15,
                            height: widget.modalHeight,
                            width: widget.modalWidth,
                            agents: _agents,
                            userLatitude: _latitude,
                            userLongitude: _longitude,
                            userName: _userName,
                            onSmsClick: (agentName, agentAddress, agentNumber) =>
                                _handleSmsClick(context, agentName, agentAddress, agentNumber),
                          ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Custom painter for drawing the arrow pointing to the chevron button
class _ArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;

    final path = Path();
    // Draw a left-pointing triangle (arrow pointing right to left)
    path.moveTo(0, size.height / 2); // Left point
    path.lineTo(size.width, 0); // Top right
    path.lineTo(size.width, size.height); // Bottom right
    path.close();

    canvas.drawPath(path, paint);
    
    // Add shadow for depth
    final shadowPaint = Paint()
      ..color = Colors.black.withValues(alpha: 0.2)
      ..style = PaintingStyle.fill;
    
    final shadowPath = Path();
    shadowPath.moveTo(0, size.height / 2);
    shadowPath.lineTo(size.width, 0);
    shadowPath.lineTo(size.width, size.height);
    shadowPath.close();
    
    canvas.save();
    canvas.translate(1, 1);
    canvas.drawPath(shadowPath, shadowPaint);
    canvas.restore();
    
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}