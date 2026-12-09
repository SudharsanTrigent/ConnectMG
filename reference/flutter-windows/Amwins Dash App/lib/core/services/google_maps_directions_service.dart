import 'dart:convert';
import 'dart:math' as math;
import 'package:http/http.dart' as http;
import '../../data/models/agent_map_modal.dart';

/// Google Maps Directions API service for route optimization
class GoogleMapsDirectionsService {
  static const String _baseUrl = 'https://maps.googleapis.com/maps/api/directions';
  static const int _timeout = 20000;

  /// Get optimized route using Google Maps Directions API with optimize:true
  /// 
  /// This method uses the Google Maps Directions API to create an optimized route
  /// connecting all agents in the most efficient order.
  /// 
  /// How optimization works:
  /// 1. When there are 3+ agents, all agents (except origin/destination) become waypoints
  /// 2. The API parameter "optimize:true" is added to the waypoints parameter
  /// 3. Google automatically reorders waypoints to minimize travel time/distance
  /// 4. The response includes a 'waypoint_order' array showing the optimized sequence
  /// 
  /// Requirements for optimization:
  /// - Need at least 2 waypoints (which means 3+ total agents when using origin)
  /// - Or 3+ agents when not using origin (first agent = origin, rest = waypoints)
  /// 
  /// For single agent: creates a simple route from origin to agent (no optimization needed)
  /// For multiple agents: creates optimized route connecting all agents in best order
  static Future<Map<String, dynamic>> getOptimizedRoute({
    required String apiKey,
    required List<AgentMapModel> agents,
    double? originLat,
    double? originLng,
  }) async {
    if (agents.isEmpty) {
      throw Exception('No agents provided');
    }

    // Filter agents with valid coordinates
    final validAgents = agents.where((agent) {
      final lat = agent.lat != null ? double.tryParse(agent.lat!) : null;
      final lng = agent.long != null ? double.tryParse(agent.long!) : null;
      return lat != null && lng != null;
    }).toList();

    if (validAgents.isEmpty) {
      throw Exception('No agents with valid coordinates');
    }

    // Calculate agent center to check if origin is too far
    double agentCenterLat = 0;
    double agentCenterLng = 0;
    for (var agent in validAgents) {
      agentCenterLat += double.parse(agent.lat!);
      agentCenterLng += double.parse(agent.long!);
    }
    agentCenterLat /= validAgents.length;
    agentCenterLng /= validAgents.length;

    // Check if origin is too far from agents (more than 100km or in different region)
    bool useOrigin = false;
    if (originLat != null && originLng != null) {
      final distance = _calculateDistance(
        originLat!,
        originLng!,
        agentCenterLat,
        agentCenterLng,
      );
      // Use origin only if it's within 100km of agents
      useOrigin = distance < 100000; // 100km in meters
    }

    // Single agent - create route from origin (if close) or just show the agent
    if (validAgents.length == 1) {
      final agent = validAgents[0];
      final destLat = double.parse(agent.lat!);
      final destLng = double.parse(agent.long!);

      if (useOrigin) {
        // Use origin if it's close to the agent
        return await _getRoute(
          apiKey: apiKey,
          origin: '$originLat,$originLng',
          destination: '$destLat,$destLng',
          waypoints: [],
        );
      } else {
        // Origin too far, create a circular route (same start and end)
        // This will show just the agent location
        return await _getRoute(
          apiKey: apiKey,
          origin: '$destLat,$destLng',
          destination: '$destLat,$destLng',
          waypoints: [],
        );
      }
    }

    // Multiple agents - create route connecting all agents
    // Uses Google Maps Directions API with optimize:true to reorder waypoints
    // for the most efficient route connecting all agents
    final waypoints = <String>[];
    String origin;
    String destination;

    if (useOrigin) {
      // Use provided origin (user's current location)
      origin = '$originLat,$originLng';
      // Add all agents as waypoints (excluding the last one which will be destination)
      // This allows Google to optimize the order of visiting all agents
      for (var i = 0; i < validAgents.length - 1; i++) {
        final agent = validAgents[i];
        final lat = double.parse(agent.lat!);
        final lng = double.parse(agent.long!);
        waypoints.add('$lat,$lng');
      }
      // Last agent is the destination
      final lastAgent = validAgents.last;
      destination = '${double.parse(lastAgent.lat!)},${double.parse(lastAgent.long!)}';
    } else {
      // Origin too far, use first agent as origin
      final firstAgent = validAgents.first;
      origin = '${double.parse(firstAgent.lat!)},${double.parse(firstAgent.long!)}';
      
      // Rest as waypoints (excluding the last one which will be destination)
      // This allows Google to optimize the order of visiting the remaining agents
      for (var i = 1; i < validAgents.length - 1; i++) {
        final agent = validAgents[i];
        final lat = double.parse(agent.lat!);
        final lng = double.parse(agent.long!);
        waypoints.add('$lat,$lng');
      }
      
      // Last agent is destination
      final lastAgent = validAgents.last;
      destination = '${double.parse(lastAgent.lat!)},${double.parse(lastAgent.long!)}';
    }

    // Google Maps Directions API requires at least 2 waypoints to use optimize:true
    // If we have 2+ waypoints, enable optimization to reorder them for best route
    final shouldOptimize = waypoints.length >= 2;
    
    if (shouldOptimize) {
      print(' Route optimization enabled: ${waypoints.length} waypoints will be reordered');
    } else {
      print('ℹ Route optimization skipped: Need 2+ waypoints (currently ${waypoints.length})');
    }

    return await _getRoute(
      apiKey: apiKey,
      origin: origin,
      destination: destination,
      waypoints: waypoints,
      optimizeWaypoints: shouldOptimize, // Enable optimization only when 2+ waypoints
    );
  }

  /// Calculate distance between two points using Haversine formula (in meters)
  static double _calculateDistance(double lat1, double lon1, double lat2, double lon2) {
    const double earthRadius = 6371000; // Earth radius in meters
    
    final dLat = _toRadians(lat2 - lat1);
    final dLon = _toRadians(lon2 - lon1);
    
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(_toRadians(lat1)) * math.cos(_toRadians(lat2)) *
        math.sin(dLon / 2) * math.sin(dLon / 2);
    
    final c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
    
    return earthRadius * c;
  }

  static double _toRadians(double degrees) {
    return degrees * (math.pi / 180);
  }

  /// Get route from Google Maps Directions API
  /// 
  /// When optimizeWaypoints is true and there are 2+ waypoints, the API will:
  /// 1. Reorder waypoints to find the most efficient route
  /// 2. Return a 'waypoint_order' array showing the optimized order
  /// 3. The route will connect all waypoints in the optimized sequence
  static Future<Map<String, dynamic>> _getRoute({
    required String apiKey,
    required String origin,
    required String destination,
    required List<String> waypoints,
    bool optimizeWaypoints = false,
  }) async {
    // Build waypoints parameter
    // Format: "optimize:true|waypoint1|waypoint2|..." when optimization is enabled
    // Format: "waypoint1|waypoint2|..." when optimization is disabled
    String waypointsParam = '';
    if (waypoints.isNotEmpty) {
      final waypointsStr = waypoints.join('|');
      if (optimizeWaypoints && waypoints.length >= 2) {
        // Add optimize:true prefix to enable waypoint reordering
        // Google Maps API will automatically reorder waypoints for optimal route
        waypointsParam = 'optimize:true|$waypointsStr';
        print(' Using optimize:true for ${waypoints.length} waypoints');
      } else {
        waypointsParam = waypointsStr;
        if (optimizeWaypoints && waypoints.length < 2) {
          print(' Optimization requested but only ${waypoints.length} waypoint(s). Need 2+ for optimization.');
        }
      }
    }

    // Build URL
    final urlString = '$_baseUrl/json?key=$apiKey&origin=$origin&destination=$destination';
    final url = waypointsParam.isNotEmpty
        ? Uri.parse('$urlString&waypoints=$waypointsParam')
        : Uri.parse(urlString);

    print(' Google Maps Directions API: ${url.toString().replaceAll(apiKey, 'KEY_HIDDEN')}');

    try {
      final response = await http.get(url).timeout(
        Duration(milliseconds: _timeout),
      );

      print(' Response Status: ${response.statusCode}');

      if (response.statusCode == 200) {
        final responseData = jsonDecode(response.body) as Map<String, dynamic>;
        
        if (responseData['status'] == 'OK') {
          print(' Route received successfully');
          
          // Extract route information
          final routes = responseData['routes'] as List<dynamic>;
          if (routes.isEmpty) {
            throw Exception('No routes found');
          }

          final route = routes[0] as Map<String, dynamic>;
          final legs = route['legs'] as List<dynamic>;
          final overviewPolyline = route['overview_polyline'] as Map<String, dynamic>;
          final polylinePoints = overviewPolyline['points'] as String;

          // Get optimized waypoint order if available
          List<int>? waypointOrder;
          if (route.containsKey('waypoint_order')) {
            waypointOrder = (route['waypoint_order'] as List<dynamic>)
                .map((e) => e as int)
                .toList();
          }

          return {
            'status': 'OK',
            'polyline': polylinePoints,
            'legs': legs,
            'waypointOrder': waypointOrder,
            'distance': _calculateTotalDistance(legs),
            'duration': _calculateTotalDuration(legs),
          };
        } else {
          final status = responseData['status'] as String;
          final errorMessage = responseData['error_message'] as String? ?? status;
          throw Exception('Directions API error: $errorMessage');
        }
      } else {
        throw Exception('HTTP Error: ${response.statusCode} - ${response.body}');
      }
    } catch (e) {
      print(' Network error: $e');
      throw Exception('Network error: $e');
    }
  }

  /// Calculate total distance from route legs
  static Map<String, dynamic> _calculateTotalDistance(List<dynamic> legs) {
    int totalMeters = 0;
    for (var leg in legs) {
      final distance = leg['distance'] as Map<String, dynamic>;
      totalMeters += distance['value'] as int;
    }
    return {
      'value': totalMeters,
      'text': _formatDistance(totalMeters),
    };
  }

  /// Calculate total duration from route legs
  static Map<String, dynamic> _calculateTotalDuration(List<dynamic> legs) {
    int totalSeconds = 0;
    for (var leg in legs) {
      final duration = leg['duration'] as Map<String, dynamic>;
      totalSeconds += duration['value'] as int;
    }
    return {
      'value': totalSeconds,
      'text': _formatDuration(totalSeconds),
    };
  }

  /// Format distance in meters to readable string
  static String _formatDistance(int meters) {
    if (meters < 1000) {
      return '$meters m';
    } else {
      final km = (meters / 1000).toStringAsFixed(1);
      return '$km km';
    }
  }

  /// Format duration in seconds to readable string
  static String _formatDuration(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    if (hours > 0) {
      return '${hours}h ${minutes}m';
    } else {
      return '${minutes}m';
    }
  }
}
