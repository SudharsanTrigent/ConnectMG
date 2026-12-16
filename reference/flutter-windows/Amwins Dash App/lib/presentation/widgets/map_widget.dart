import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:dash/data/models/agent_map_modal.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_windows/webview_windows.dart';
import 'package:url_launcher/url_launcher.dart';
// import '../../data/models/agent_model.dart';

/// Reusable map widget using Google Maps via WebView
class MapWidget extends StatefulWidget {
  /// Default latitude for map center
  final double defaultLatitude;
  
  /// Default longitude for map center
  final double defaultLongitude;
  
  /// Default zoom level (1-20)
  final int defaultZoom;
  
  /// Google Maps API Key
  final String apiKey;
  
  /// Widget height
  final double? height;
  
  /// Widget width
  final double? width;

  /// List of agents to display as markers on the map
  final List<AgentMapModel>? agents;

  /// User's current location to display as a red marker
  final double? userLatitude;
  final double? userLongitude;

  /// User's name to display in the info window
  final String? userName;

  /// Callback when an agent add action is triggered from the map
  final void Function(String agentNumber)? onAgentAdd;

  /// Callback when SMS icon is clicked
  final void Function(String agentName, String agentAddress, String? agentNumber)? onSmsClick;

  /// Callback when Email icon is clicked
  final void Function(String agentName, String? agentNumber)? onEmailClick;

  /// Use add-only info window actions (no SMS/redirect)
  final bool addOnlyInfoWindow;
  
  /// Show info window icons (add, SMS, redirect)
  final bool showInfoWindowIcons;
  
  /// Route polyline string (encoded) to display on map
  final String? routePolyline;
  
  /// Optional controller for map actions
  final MapWidgetController? controller;
  
  /// Map type: 'roadmap' or 'satellite' (default: 'roadmap')
  final String mapType;
  
  /// Whether to fit bounds to markers/route (default: true)
  /// If false, uses defaultZoom instead
  final bool fitBounds;

  /// Agent numbers that are in the scheduler; shown as green on the map.
  /// When null or empty, agents use status-based colors (active/suspended/cancelled).
  final List<String>? scheduledAgentNumbers;

  const MapWidget({
    super.key,
    required this.defaultLatitude,
    required this.defaultLongitude,
    this.defaultZoom = 15,
    required this.apiKey,
    this.height,
    this.width,
    this.agents,
    this.userLatitude,
    this.userLongitude,
    this.userName,
    this.onAgentAdd,
    this.onSmsClick,
    this.onEmailClick,
    this.addOnlyInfoWindow = false,
    this.showInfoWindowIcons = true,
    this.routePolyline,
    this.controller,
    this.mapType = 'roadmap',
    this.fitBounds = true,
    this.scheduledAgentNumbers,
  });

  @override
  State<MapWidget> createState() => _MapWidgetState();
}

class _MapWidgetState extends State<MapWidget> {
  WebviewController? _controller;
  bool _isLoading = true;
  String? _errorMessage;
  Timer? _urlPollingTimer;
  Completer<void> _mapReadyCompleter = Completer<void>();

  @override
  void initState() {
    super.initState();
    widget.controller?._attach(this);
    _initializeWebView();
  }

  @override
  void didUpdateWidget(MapWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller?._detach(this);
      widget.controller?._attach(this);
    }
    
    // Check if latitude, longitude, or route polyline have changed
    final latChanged = oldWidget.defaultLatitude != widget.defaultLatitude;
    final lngChanged = oldWidget.defaultLongitude != widget.defaultLongitude;
    final routePolylineChanged = oldWidget.routePolyline != widget.routePolyline;
    
    // Always reload if critical map properties changed
    if (latChanged || lngChanged || routePolylineChanged) {
      print(' MapWidget: Detected critical changes - Reloading map');
      _loadMapHtml();
      return;
    }
    
    // Check if agents list structure changed (different agents, different count, or different agent numbers)
    // This handles:
    // 1. Other screens that pass filtered/changing agent lists - will reload as expected (backward compatible)
    // 2. New search results with different agents - will reload
    // 3. Call plan tableview that passes all agents consistently - won't reload unnecessarily
    final agentsChanged = _agentsListChanged(oldWidget.agents, widget.agents);
    if (agentsChanged) {
      // Agent list structure changed - reload map with new agents
      // This ensures backward compatibility with other screens
      print(' MapWidget: Agent list structure changed - Reloading map with new agents');
      _loadMapHtml();
    }
    // If agents list structure hasn't changed (same agents, same order), we skip reloading
    // This allows visibility to be controlled via JavaScript (showMarker/hideMarker)
    // without triggering unnecessary map reloads
  }

  /// Check if agents list has changed
  bool _agentsListChanged(List<AgentMapModel>? oldAgents, List<AgentMapModel>? newAgents) {
    if (oldAgents == null && newAgents == null) return false;
    if (oldAgents == null || newAgents == null) return true;
    if (oldAgents.length != newAgents.length) return true;
    
    // Check if any agent number has changed
    for (int i = 0; i < oldAgents.length; i++) {
      if (oldAgents[i].agentNumber != newAgents[i].agentNumber) {
        return true;
      }
    }
    return false;
  }

  /// Show a marker by agent number (without reloading map)
  Future<void> showMarker(String agentNumber) async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final encoded = jsonEncode(agentNumber);
      await _controller?.executeScript('showMarker($encoded);');
    } catch (e) {
      print('Error showing marker: $e');
    }
  }

  /// Hide a marker by agent number (without reloading map)
  Future<void> hideMarker(String agentNumber) async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final encoded = jsonEncode(agentNumber);
      await _controller?.executeScript('hideMarker($encoded);');
    } catch (e) {
      print('Error hiding marker: $e');
    }
  }

  /// Update marker visibility for multiple agents at once
  /// agentNumbersToShow: List of agent numbers that should be visible
  Future<void> updateMarkerVisibility(List<String> agentNumbersToShow) async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final encoded = jsonEncode(agentNumbersToShow);
      await _controller?.executeScript('updateMarkerVisibility($encoded);');
    } catch (e) {
      print('Error updating marker visibility: $e');
    }
  }

  /// Update marker colors: scheduled agents = green, others = by status (active/suspended/cancelled)
  Future<void> updateMarkerColors(List<String> scheduledAgentNumbers) async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final encoded = jsonEncode(scheduledAgentNumbers);
      await _controller?.executeScript('updateMarkerColors($encoded);');
    } catch (e) {
      print('Error updating marker colors: $e');
    }
  }

  Future<void> _initializeWebView() async {
    try {
      if (!Platform.isWindows) {
        setState(() {
          _errorMessage = 'Map widget is only supported on Windows';
          _isLoading = false;
        });
        return;
      }

      _controller = WebviewController();
      await _controller?.initialize();
      
      // Set background color and popup policy
      _controller?.setBackgroundColor(Colors.white);
      _controller?.setPopupWindowPolicy(WebviewPopupWindowPolicy.deny);

      await _loadMapHtml();

      setState(() {
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = 'Failed to initialize map: $e';
        _isLoading = false;
      });
    }
  }

  Future<void> _loadMapHtml() async {
    try {
      _mapReadyCompleter = Completer<void>();
      // Load HTML template from assets
      final htmlContent = await rootBundle.loadString('assets/html/map.html');
      
      // Prepare agents data for JavaScript
      String agentsJson = '[]';
      if (widget.agents != null && widget.agents!.isNotEmpty) {
        final agentsList = widget.agents!.map((agent) {
          // Parse lat and long from strings to doubles
          final lat = agent.lat != null ? double.tryParse(agent.lat!) : null;
          final lng = agent.long != null ? double.tryParse(agent.long!) : null;
          
          if (lat != null && lng != null) {
            return {
              'lat': lat,
              'lng': lng,
              'name': agent.agentName1,
              'address': agent.agentAddress1 ?? '',
              'city': agent.agentCity ?? '',
              'state': agent.agentState ?? '',
              'phone': agent.agentPhoneNumber ?? '',
              'distance': agent.distance,
              'status': agent.agentCurrentStatus ?? '', // Pass agent status for color coding
              'agent_number': agent.agentNumber,
            };
          }
          return null;
        }).where((agent) => agent != null).toList();
        
        agentsJson = jsonEncode(agentsList);
        print(' MapWidget: Prepared ${agentsList.length} agents for map display');
      }
      
      // Prepare user location data for JavaScript
      // Format as a JSON string that will be properly quoted in JavaScript
      String userLocationJson = 'null';
      if (widget.userLatitude != null && widget.userLongitude != null) {
        // Create JSON string - will be inserted as a string literal in JavaScript
        final locationMap = {
          'lat': widget.userLatitude,
          'lng': widget.userLongitude,
        };
        // Escape single quotes in JSON and wrap in single quotes for JavaScript string literal
        final jsonString = jsonEncode(locationMap);
        // Escape any single quotes that might be in the JSON (though there shouldn't be any)
        final escapedJson = jsonString.replaceAll("'", "\\'");
        userLocationJson = "'$escapedJson'"; // Wrap in quotes for JS string literal
        print(' MapWidget: Prepared user location for map display - Lat: ${widget.userLatitude}, Lng: ${widget.userLongitude}');
        print(' MapWidget: User location JSON string: $userLocationJson');
      } else {
        print(' MapWidget: User location not provided (userLatitude or userLongitude is null)');
      }
      
      // Prepare user name for JavaScript
      String userNameJs = "'You'"; // Default fallback
      if (widget.userName != null && widget.userName!.isNotEmpty) {
        // Escape single quotes and wrap in single quotes for JS string literal
        final escapedName = widget.userName!.replaceAll("'", "\\'").replaceAll('"', '\\"');
        userNameJs = "'$escapedName'";
        print(' MapWidget: User name for map: ${widget.userName}');
      }
      
      // Prepare route polyline for JavaScript
      // We need to properly escape the string for JavaScript insertion
      // Since it will be inserted into: const routePolylineStr = ROUTE_POLYLINE_PLACEHOLDER;
      // We use jsonEncode to get proper escaping, then remove the outer quotes
      // because the JavaScript string literal will provide them
      String routePolylineJs = 'null';
      if (widget.routePolyline != null && widget.routePolyline!.isNotEmpty) {
        // jsonEncode properly escapes all special characters and adds quotes
        // We'll keep the JSON-encoded format so JavaScript can parse it correctly
        routePolylineJs = jsonEncode(widget.routePolyline);
        print('🗺️ MapWidget: Route polyline provided');
        print('  Length: ${widget.routePolyline!.length} characters');
        print('  Preview: ${widget.routePolyline!.substring(0, widget.routePolyline!.length > 50 ? 50 : widget.routePolyline!.length)}...');
        print('  JSON encoded: $routePolylineJs');
        print('  JSON encoded length: ${routePolylineJs.length} characters');
        print('  First 100 chars of encoded: ${routePolylineJs.length > 100 ? routePolylineJs.substring(0, 100) + "..." : routePolylineJs}');
      } else {
        print('🗺️ MapWidget: No route polyline provided');
        if (widget.routePolyline == null) {
          print('  Reason: routePolyline is null');
        } else if (widget.routePolyline!.isEmpty) {
          print('  Reason: routePolyline is empty');
        }
      }
      
      // Replace placeholders with actual values
      // USER_LOCATION_PLACEHOLDER will be replaced with a quoted JSON string
      String processedHtml = htmlContent
          .replaceAll('LAT_PLACEHOLDER', widget.defaultLatitude.toString())
          .replaceAll('LONG_PLACEHOLDER', widget.defaultLongitude.toString())
          .replaceAll('ZOOM_PLACEHOLDER', widget.defaultZoom.toString())
          .replaceAll('API_KEY_PLACEHOLDER', widget.apiKey)
          .replaceAll('AGENTS_DATA_PLACEHOLDER', agentsJson)
          .replaceAll('USER_LOCATION_PLACEHOLDER', userLocationJson)
          .replaceAll('USER_NAME_PLACEHOLDER', userNameJs)
          .replaceAll('ROUTE_POLYLINE_PLACEHOLDER', routePolylineJs)
          .replaceAll('MAP_TYPE_PLACEHOLDER', widget.mapType)
          .replaceAll(
            'FIT_BOUNDS_PLACEHOLDER',
            widget.fitBounds ? 'true' : 'false',
          )
          .replaceAll(
            'ADD_ONLY_MODE_PLACEHOLDER',
            widget.addOnlyInfoWindow ? 'true' : 'false',
          )
          .replaceAll(
            'SHOW_INFO_WINDOW_ICONS_PLACEHOLDER',
            widget.showInfoWindowIcons ? 'true' : 'false',
          )
          .replaceAll(
            'SCHEDULED_AGENT_NUMBERS_PLACEHOLDER',
            jsonEncode(widget.scheduledAgentNumbers ?? []),
          );
      
      // Debug: Verify placeholder was replaced
      if (widget.routePolyline != null && widget.routePolyline!.isNotEmpty) {
        if (processedHtml.contains('ROUTE_POLYLINE_PLACEHOLDER')) {
          print('⚠️ WARNING: ROUTE_POLYLINE_PLACEHOLDER was not replaced!');
        } else {
          print('✅ ROUTE_POLYLINE_PLACEHOLDER was successfully replaced');
          // Check if the value appears in the HTML (check for the actual encoded value)
          // The JSON encoded value will have quotes, so check for the inner content
          final innerValue = widget.routePolyline!.substring(0, widget.routePolyline!.length > 30 ? 30 : widget.routePolyline!.length);
          if (processedHtml.contains(innerValue)) {
            print('✅ Route polyline value found in processed HTML');
          } else {
            print('⚠️ Route polyline value NOT found in processed HTML');
            print('   Searching for: $innerValue');
            // Try to find where ROUTE_POLYLINE_PLACEHOLDER was in the original
            final placeholderIndex = htmlContent.indexOf('ROUTE_POLYLINE_PLACEHOLDER');
            if (placeholderIndex != -1) {
              final contextStart = (placeholderIndex - 50).clamp(0, htmlContent.length);
              final contextEnd = (placeholderIndex + 100).clamp(0, htmlContent.length);
              print('   Original context: ...${htmlContent.substring(contextStart, contextEnd)}...');
              
              final replacedContextStart = (placeholderIndex - 50).clamp(0, processedHtml.length);
              final replacedContextEnd = (placeholderIndex + routePolylineJs.length + 50).clamp(0, processedHtml.length);
              print('   Replaced context: ...${processedHtml.substring(replacedContextStart, replacedContextEnd)}...');
            }
          }
        }
      }

      // Create a data URI to load the HTML content
      final dataUri = Uri.dataFromString(
        processedHtml,
        mimeType: 'text/html',
        encoding: Encoding.getByName('utf-8'),
      );

      // Load the HTML content into WebView
      await _controller?.loadUrl(dataUri.toString());
      if (!_mapReadyCompleter.isCompleted) {
        _mapReadyCompleter.complete();
      }
      
      // Wait a bit for map to initialize, then check route status
      Future.delayed(const Duration(seconds: 2), () async {
        await _checkRouteStatus();
      });
      
      // Start polling for external URLs to open
      _startUrlPolling();
    } catch (e) {
      if (!_mapReadyCompleter.isCompleted) {
        _mapReadyCompleter.completeError(e);
      }
      throw Exception('Failed to load map HTML: $e');
    }
  }

  Future<void> _waitUntilReady() async {
    if (_isLoading) return;
    try {
      await _mapReadyCompleter.future;
    } catch (_) {
      // ignore readiness errors and let executeScript fail gracefully
    }
  }
  
  /// Start polling for URLs that need to be opened externally and map actions
  void _startUrlPolling() {
    _urlPollingTimer?.cancel();
    _urlPollingTimer = Timer.periodic(const Duration(milliseconds: 500), (timer) async {
      if (_controller == null) {
        timer.cancel();
        return;
      }
      
      try {
        // Check if there's a URL to open
        final result = await _controller?.executeScript(
          'window.externalUrlToOpen ? JSON.stringify(window.externalUrlToOpen) : null;',
        );
        
        if (result != null && result.toString().trim() != 'null' && result.toString().isNotEmpty) {
          String urlString = result.toString().trim();
          
          // Remove JSON quotes if present
          if (urlString.startsWith('"') && urlString.endsWith('"')) {
            urlString = urlString.substring(1, urlString.length - 1);
          }
          
          // Clear the variable in JavaScript
          await _controller?.executeScript('window.externalUrlToOpen = null;');
          
          // Open the URL externally
          if (urlString.isNotEmpty && urlString.startsWith('http')) {
            final uri = Uri.parse(urlString);
            if (await canLaunchUrl(uri)) {
              await launchUrl(uri, mode: LaunchMode.externalApplication);
              print('Opened external URL: $urlString');
            } else {
              print('Cannot launch URL: $urlString');
            }
          }
        }

        // Check if there's an agent add action
        final agentResult = await _controller?.executeScript(
          'window.agentToAdd ? JSON.stringify(window.agentToAdd) : null;',
        );
        if (agentResult != null &&
            agentResult.toString().trim() != 'null' &&
            agentResult.toString().isNotEmpty) {
          String agentString = agentResult.toString().trim();
          if (agentString.startsWith('"') && agentString.endsWith('"')) {
            agentString = agentString.substring(1, agentString.length - 1);
          }
          await _controller?.executeScript('window.agentToAdd = null;');
          try {
            final decoded = jsonDecode(agentString);
            final agentNumber = decoded['agent_number']?.toString();
            if (agentNumber != null && widget.onAgentAdd != null) {
              widget.onAgentAdd!(agentNumber);
            }
          } catch (e) {
            print('Error decoding agent add action: $e');
          }
        }

        // Check if there's an SMS action
        final smsResult = await _controller?.executeScript(
          'window.smsToSend ? JSON.stringify(window.smsToSend) : null;',
        );
        if (smsResult != null &&
            smsResult.toString().trim() != 'null' &&
            smsResult.toString().isNotEmpty) {
          String smsString = smsResult.toString().trim();
          if (smsString.startsWith('"') && smsString.endsWith('"')) {
            smsString = smsString.substring(1, smsString.length - 1);
          }
          await _controller?.executeScript('window.smsToSend = null;');
          try {
            final decoded = jsonDecode(smsString);
            final agentName = decoded['agentName']?.toString() ?? '';
            final agentAddress = decoded['agentAddress']?.toString() ?? '';
            final agentNumber = decoded['agentNumber']?.toString();
            if (agentName.isNotEmpty && widget.onSmsClick != null) {
              widget.onSmsClick!(agentName, agentAddress, agentNumber);
            }
          } catch (e) {
            print('Error decoding SMS action: $e');
          }
        }

        // Check if there's an Email action
        final emailResult = await _controller?.executeScript(
          'window.emailToSend ? JSON.stringify(window.emailToSend) : null;',
        );
        if (emailResult != null &&
            emailResult.toString().trim() != 'null' &&
            emailResult.toString().isNotEmpty) {
          String emailString = emailResult.toString().trim();
          if (emailString.startsWith('"') && emailString.endsWith('"')) {
            emailString = emailString.substring(1, emailString.length - 1);
          }
          await _controller?.executeScript('window.emailToSend = null;');
          try {
            final decoded = jsonDecode(emailString);
            final agentName = decoded['agentName']?.toString() ?? '';
            final agentNumber = decoded['agentNumber']?.toString();
            if (agentName.isNotEmpty && widget.onEmailClick != null) {
              widget.onEmailClick!(agentName, agentNumber);
            }
          } catch (e) {
            print('Error decoding Email action: $e');
          }
        }

      } catch (e) {
        // Silently handle errors (polling will continue)
        // print('Error polling for external URL: $e');
      }
    });
  }

  /// Navigate to a specific location on the map
  Future<void> navigateToLocation({
    required double latitude,
    required double longitude,
    String? locationName,
    int? zoomLevel,
  }) async {
    if (_controller == null) return;

    try {
      await _waitUntilReady();
      final locationNameParam = locationName != null ? "'$locationName'" : 'null';
      final zoomParam = zoomLevel != null ? zoomLevel.toString() : 'null';
      await _controller?.executeScript(
        'navigateToLocation($latitude, $longitude, $locationNameParam, $zoomParam);',
      );
    } catch (e) {
      print('Error navigating to location: $e');
    }
  }

  /// Focus map on a specific agent and open info window
  Future<void> focusAgent({
    required String agentNumber,
    int? zoomLevel,
  }) async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final encoded = jsonEncode(agentNumber);
      final zoomParam = zoomLevel != null ? zoomLevel.toString() : 'null';
      await _controller?.executeScript(
        'focusAgent($encoded, $zoomParam);',
      );
    } catch (e) {
      print('Error focusing agent: $e');
    }
  }

  /// Check route drawing status from JavaScript
  Future<void> _checkRouteStatus() async {
    if (_controller == null) return;
    try {
      await _waitUntilReady();
      final result = await _controller?.executeScript(
        '''
        (function() {
          const status = {
            drawn: typeof window.routeDrawn !== 'undefined' ? window.routeDrawn : false,
            error: window.routeError || null,
            hasRoutePath: typeof window.routePath !== 'undefined' && window.routePath !== null,
            debugLogs: window.routeDebugLogs || []
          };
          return JSON.stringify(status);
        })();
        ''',
      );
      
      if (result != null && result.toString().trim() != 'null') {
        try {
          final status = jsonDecode(result.toString()) as Map<String, dynamic>;
          final drawn = status['drawn'] as bool? ?? false;
          final error = status['error'] as String?;
          final hasRoutePath = status['hasRoutePath'] as bool? ?? false;
          final debugLogs = status['debugLogs'] as List<dynamic>? ?? [];
          
          print('🗺️ Route Status Check:');
          print('  Drawn: $drawn');
          print('  Has Route Path: $hasRoutePath');
          if (error != null) {
            print('  Error: $error');
          }
          
          if (debugLogs.isNotEmpty) {
            print('  JavaScript Debug Logs:');
            for (var log in debugLogs) {
              final logMap = log as Map<String, dynamic>;
              final type = logMap['type'] as String? ?? 'log';
              final message = logMap['message'] as String? ?? '';
              print('    [$type] $message');
            }
          }
          
          if (!drawn && widget.routePolyline != null && widget.routePolyline!.isNotEmpty) {
            print('⚠️ WARNING: Route polyline was provided but route was not drawn!');
            if (error != null) {
              print('   Error message: $error');
            }
          }
        } catch (e) {
          print('Error parsing route status: $e');
          print('Raw result: $result');
        }
      }
    } catch (e) {
      print('Error checking route status: $e');
    }
  }

  @override
  void dispose() {
    widget.controller?._detach(this);
    _urlPollingTimer?.cancel();
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_errorMessage != null) {
      return Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          color: Colors.grey[200],
          borderRadius: BorderRadius.circular(8),
        ),
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, color: Colors.red, size: 48),
              const SizedBox(height: 16),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text(
                  _errorMessage!,
                  style: const TextStyle(color: Colors.red),
                  textAlign: TextAlign.center,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (_isLoading) {
      return Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          color: Colors.grey[200],
          borderRadius: BorderRadius.circular(8),
        ),
        child: const Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    if (_controller == null) {
      return Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          color: Colors.grey[200],
          borderRadius: BorderRadius.circular(8),
        ),
        child: const Center(
          child: Text('Map not available'),
        ),
      );
    }

    return SizedBox(
      height: widget.height,
      width: widget.width,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: Webview(
          _controller!,
        ),
      ),
    );
  }
}

class MapWidgetController {
  _MapWidgetState? _state;

  void _attach(_MapWidgetState state) {
    _state = state;
  }

  void _detach(_MapWidgetState state) {
    if (_state == state) {
      _state = null;
    }
  }

  Future<void> focusAgent({
    required String agentNumber,
    int? zoomLevel,
  }) async {
    await _state?.focusAgent(agentNumber: agentNumber, zoomLevel: zoomLevel);
  }

  Future<void> navigateToLocation({
    required double latitude,
    required double longitude,
    String? locationName,
    int? zoomLevel,
  }) async {
    await _state?.navigateToLocation(
      latitude: latitude,
      longitude: longitude,
      locationName: locationName,
      zoomLevel: zoomLevel,
    );
  }

  Future<void> showMarker(String agentNumber) async {
    await _state?.showMarker(agentNumber);
  }

  Future<void> hideMarker(String agentNumber) async {
    await _state?.hideMarker(agentNumber);
  }

  Future<void> updateMarkerVisibility(List<String> agentNumbersToShow) async {
    await _state?.updateMarkerVisibility(agentNumbersToShow);
  }

  Future<void> updateMarkerColors(List<String> scheduledAgentNumbers) async {
    await _state?.updateMarkerColors(scheduledAgentNumbers);
  }
}
