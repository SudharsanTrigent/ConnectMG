import 'dart:async';
import 'package:flutter/material.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:geolocator/geolocator.dart';
import 'storage_service.dart';
import '../../domain/usecases/search_agents_usecase.dart';
import '../../data/repositories/auth_repository_impl.dart'; // For Either type
import '../../presentation/view_models/summary_view_model.dart';

/// Service for getting current location
class LocationService {
  final StorageService _storageService;
  Timer? _locationUpdateTimer;
  bool _isInitialized = false;
  
  static const String _latitudeKey = 'user_latitude';
  static const String _longitudeKey = 'user_longitude';
  static const String _lastUpdateKey = 'location_last_update';
  
  // Callback to notify when agents are updated
  VoidCallback? _onAgentsUpdated;
  
  LocationService(this._storageService);
  
  /// Set callback to be called when agents are updated (after API response)
  void setOnAgentsUpdatedCallback(VoidCallback? callback) {
    _onAgentsUpdated = callback;
    print(' LocationService: Agents updated callback registered');
  }
  /// Check if location services are enabled
  Future<bool> isLocationServiceEnabled() async {
    return await Geolocator.isLocationServiceEnabled();
  }

  /// Check location permission status
  Future<LocationPermission> checkPermission() async {
    return await Geolocator.checkPermission();
  }

  /// Request location permission
  Future<LocationPermission> requestPermission() async {
    return await Geolocator.requestPermission();
  }

  /// Get current position
  /// Returns null if permission is denied or location service is disabled
  Future<Position?> getCurrentPosition({
    LocationAccuracy desiredAccuracy = LocationAccuracy.high,
    int timeLimit = 30,
  }) async {
    try {
      // Check if location services are enabled
      bool serviceEnabled = await isLocationServiceEnabled();
      if (!serviceEnabled) {
        print('LocationService: Location services are disabled');
        return null;
      }

      // Check permission
      LocationPermission permission = await checkPermission();
      
      if (permission == LocationPermission.denied) {
        // Request permission
        permission = await requestPermission();
        if (permission == LocationPermission.denied) {
          print('LocationService: Location permissions are denied');
          return null;
        }
      }

      if (permission == LocationPermission.deniedForever) {
        print('LocationService: Location permissions are permanently denied');
        return null;
      }

      // Get current position
      print('LocationService: Getting current position...');
      Position position = await Geolocator.getCurrentPosition(
        desiredAccuracy: desiredAccuracy,
        timeLimit: Duration(seconds: timeLimit),
      );

      print('LocationService: Current position - Lat: ${position.latitude}, Lng: ${position.longitude}');
      return position;
    } catch (e) {
      print('LocationService: Error getting current position: $e');
      return null;
    }
  }

  /// Get last known position (cached) - FAST, non-blocking
  /// This is much faster than getCurrentPosition as it uses cached location
  Future<Position?> getLastKnownPosition() async {
    try {
      Position? position = await Geolocator.getLastKnownPosition();
      if (position != null) {
        print(' LocationService: Last known position - Lat: ${position.latitude}, Lng: ${position.longitude}');
      }
      return position;
    } catch (e) {
      print(' LocationService: Error getting last known position: $e');
      return null;
    }
  }

  /// Get position stream for continuous location tracking
  /// Use this if you want the map to update as the user moves
  /// WARNING: This consumes more battery and resources
  Stream<Position>? getPositionStream({
    LocationAccuracy desiredAccuracy = LocationAccuracy.high,
    int distanceFilter = 10, // Update only when moved 10 meters
  }) {
    try {
      return Geolocator.getPositionStream(
        locationSettings: LocationSettings(
          accuracy: desiredAccuracy,
          distanceFilter: distanceFilter,
        ),
      );
    } catch (e) {
      print(' LocationService: Error getting position stream: $e');
      return null;
    }
  }

  /// Save location to SharedPreferences
  Future<void> saveLocation(double latitude, double longitude) async {
    try {
      await _storageService.saveString(_latitudeKey, latitude.toString());
      await _storageService.saveString(_longitudeKey, longitude.toString());
      await _storageService.saveString(_lastUpdateKey, DateTime.now().toIso8601String());
      print('💾 LocationService: Location saved - Lat: $latitude, Lng: $longitude');
    } catch (e) {
      print(' LocationService: Error saving location: $e');
    }
  }

  /// Get saved location from SharedPreferences
  Future<({double latitude, double longitude})?> getSavedLocation() async {
    try {
      final latStr = _storageService.getString(_latitudeKey);
      final lngStr = _storageService.getString(_longitudeKey);
      
      if (latStr != null && lngStr != null) {
        final latitude = double.tryParse(latStr);
        final longitude = double.tryParse(lngStr);
        
        if (latitude != null && longitude != null) {
          print(' LocationService: Loaded saved location - Lat: $latitude, Lng: $longitude');
          return (latitude: latitude, longitude: longitude);
        }
      }
      return null;
    } catch (e) {
      print(' LocationService: Error getting saved location: $e');
      return null;
    }
  }

  /// Reset initialization flag to allow re-initialization
  /// Call this when server switches to force fresh agent searches with new server
  void resetInitialization() {
    print('🔄 LocationService: Resetting initialization flag for server switch');
    _isInitialized = false;
  }

  /// Initialize location service - fetches and saves location
  /// Call this on app startup (e.g., in HomeScreen initState)
  /// This method is idempotent - it will only initialize once
  /// Set forceReinit to true to force re-initialization (e.g., on server switch)
  Future<void> initializeLocation({bool forceReinit = false}) async {
    // Check if already initialized to prevent duplicate API calls
    // Unless forceReinit is true (for server switch scenarios)
    if (_isInitialized && !forceReinit) {
      print('🚀 LocationService: Already initialized, skipping re-initialization...');
      return;
    }
    
    if (forceReinit) {
      print('🔄 LocationService: Force re-initialization requested (server switch)');
      _isInitialized = false; // Reset flag to allow re-initialization
    }
    
    try {
      print('🚀 LocationService: Initializing location service...');
      _isInitialized = true; // Set flag before starting to prevent concurrent calls
      
      // First, try to get current position
      final position = await getCurrentPosition(
        desiredAccuracy: LocationAccuracy.medium,
        timeLimit: 15,
      );
      // const latitude = 25.771509;
      // const longitude =  -80.203111;
      if (position != null) {
        
        await saveLocation(position.latitude, position.longitude);
        // await saveLocation(latitude, longitude);
        // Search for agents after saving location
        await _searchAgentsAfterLocationUpdate(position.latitude, position.longitude);
      } else {
        // Try last known position
        final lastPosition = await getLastKnownPosition();
        if (lastPosition != null) {
            //  await saveLocation(latitude, longitude);
          await saveLocation(lastPosition.latitude, lastPosition.longitude);
          // Search for agents after saving location
          await _searchAgentsAfterLocationUpdate(lastPosition.latitude, lastPosition.longitude);
        }
      }
      
      // Start periodic updates (every 247 seconds)
      _startPeriodicLocationUpdates();
    } catch (e) {
      _isInitialized = false; // Reset flag on error so it can be retried
      print(' LocationService: Error initializing location: $e');
    }
  }

  /// Start periodic location updates every 247 seconds
  void _startPeriodicLocationUpdates() {
    // Don't restart timer if it's already running (preserves existing periodic behavior)
    if (_locationUpdateTimer != null && _locationUpdateTimer!.isActive) {
      print('LocationService: Periodic timer already running, skipping restart to preserve 247s interval');
      return;
    }
    
    // Cancel existing timer if any (shouldn't happen due to check above, but safety measure)
    _locationUpdateTimer?.cancel();
    
    final startTime = DateTime.now();
    print(' LocationService: Starting periodic location updates timer at ${startTime.toIso8601String()}');
    print(' LocationService: Next update will trigger in 247 seconds (at ${startTime.add(const Duration(seconds: 247)).toIso8601String()})');
    
    // Update location every 247 seconds
    _locationUpdateTimer = Timer.periodic(const Duration(seconds: 247), (timer) async {
      final triggerTime = DateTime.now();
      print(' ============================================');
      print(' LocationService: 247-SECOND TIMER TRIGGERED!');
      print(' Trigger Time: ${triggerTime.toIso8601String()}');
      print(' Time since last update: ${timer.tick * 247} seconds');
      print(' LocationService: Fetching new location...');
      print(' ============================================');
      
      try {
        final fetchStartTime = DateTime.now();
        final position = await getCurrentPosition(
          desiredAccuracy: LocationAccuracy.medium,
          timeLimit: 10,
        );
        final fetchEndTime = DateTime.now();
        final fetchDuration = fetchEndTime.difference(fetchStartTime).inMilliseconds;
        // const latitude = 25.771509;
        // const longitude =  -80.203111;
        // const latitude = 33.00834158027225;
        // const longitude =  -96.73622387475767;
        if (position != null) {
          await saveLocation(position.latitude, position.longitude);
          // await saveLocation(latitude, longitude);
          print(' LocationService: Location updated successfully in ${fetchDuration}ms');
          print(' New Location - Lat: ${position.latitude}, Lng: ${position.longitude}');
          // Search for agents after saving location
          await _searchAgentsAfterLocationUpdate(position.latitude, position.longitude);
          print(' Next update scheduled in 247 seconds');
        } else {
          // Try last known position as fallback
          print(' LocationService: Current position unavailable, trying last known position...');
          final lastPosition = await getLastKnownPosition();
          if (lastPosition != null) {
            await saveLocation(lastPosition.latitude, lastPosition.longitude);
            // await saveLocation(latitude, longitude);
            print(' LocationService: Last known position saved - Lat: ${lastPosition.latitude}, Lng: ${lastPosition.longitude}');
            // Search for agents after saving location
            await _searchAgentsAfterLocationUpdate(lastPosition.latitude, lastPosition.longitude);
          } else {
            print(' LocationService: No location available (current or last known)');
          }
        }
      } catch (e) {
        print(' LocationService: Error in periodic update: $e');
      }
      print(' ============================================');
    });
    
    print(' LocationService: Periodic location updates timer started successfully');
  }

  Future<bool> refreshLocationAndSearchAgents() async {
    try {
      print(' LocationService: Manual refresh — fetching location and running agent searches...');
      final position = await getCurrentPosition(
        desiredAccuracy: LocationAccuracy.medium,
        timeLimit: 15,
      );
      if (position != null) {
        await saveLocation(position.latitude, position.longitude);
        await _searchAgentsAfterLocationUpdate(position.latitude, position.longitude);
        return true;
      }
      final lastPosition = await getLastKnownPosition();
      if (lastPosition != null) {
        await saveLocation(lastPosition.latitude, lastPosition.longitude);
        await _searchAgentsAfterLocationUpdate(lastPosition.latitude, lastPosition.longitude);
        return true;
      }
      print(' LocationService: Manual refresh — no location available');
      return false;
    } catch (e) {
      print(' LocationService: Manual refresh error: $e');
      return false;
    }
  }

  /// Trigger agent search for current saved location (used on server switch)
  /// This does NOT restart the 247 seconds timer, just triggers fresh agent searches
  Future<void> searchAgentsForCurrentLocation() async {
    try {
      final savedLocation = await getSavedLocation();
      if (savedLocation != null) {
        await _searchAgentsAfterLocationUpdate(savedLocation.latitude, savedLocation.longitude);
      } else {
        // Try to get current position if no saved location
        final position = await getCurrentPosition(
          desiredAccuracy: LocationAccuracy.medium,
          timeLimit: 10,
        );
        if (position != null) {
          await saveLocation(position.latitude, position.longitude);
          await _searchAgentsAfterLocationUpdate(position.latitude, position.longitude);
        }
      }
    } catch (e) {
      print('LocationService: Error searching agents for current location: $e');
    }
  }

  /// Search for agents after location update
  Future<void> _searchAgentsAfterLocationUpdate(double latitude, double longitude) async {
    try {
      print('🔍 LocationService: Triggering agent search after location update...');
      final searchAgentsUseCase = getIt<SearchAgentsUseCase>();
      final result = await searchAgentsUseCase.call(
        latitude: latitude,
        longitude: longitude,
        // latitude: 33.00834158027225,
        // longitude:  -96.73622387475767,
        // latitude: 25.771509,
        // longitude: -80.203111,
        // latitude: 31.9686,
        // longitude: 99.9018,
        numAgents: 8,
        radius: 0.155343, // 250 meters
        // radius: 1000,
      );
      
      if (result is Right) {
        print(' LocationService: Agent search successful after location update');
      } else if (result is Left) {
        final error = (result as Left).value;
        print(' LocationService: Agent search failed after location update: ${error.message}');
      }
      
      // Also search for checkout agents (1200m radius = 0.7456454 miles)
      await _searchCheckoutAgentsAfterLocationUpdate(latitude, longitude);
      
      // Notify that agents have been updated (after both searches complete)
      if (_onAgentsUpdated != null) {
        print(' LocationService: Notifying that agents have been updated...');
        _onAgentsUpdated!();
      }
    } catch (e) {
      print(' LocationService: Error searching agents after location update: $e');
    }
  }

  /// Search for checkout agents (1200m radius) after location update and store in SharedPreferences
  /// Uses the same clean architecture pattern: UseCase → Repository → DataSource
  Future<void> _searchCheckoutAgentsAfterLocationUpdate(double latitude, double longitude) async {
    try {
      print(' LocationService: Triggering checkout agent search (1200m radius) after location update...');
      
      // Use the same UseCase pattern for consistency
      final searchAgentsUseCase = getIt<SearchAgentsUseCase>();
      final result = await searchAgentsUseCase.call(
        latitude: latitude,
        longitude: longitude,
        // latitude: 33.00834158027225,
        // longitude:  -96.73622387475767,
        // latitude: 25.771509,
        // longitude: -80.203111,
        numAgents: 50,
        radius: 0.7456454, // 1200 meters in miles
        // radius: 1000,
        saveAsCheckout: true, // Flag to save as checkout agents
      );
      
      if (result is Right) {
        print(' LocationService: Checkout agent search successful - Found ${(result as Right).value.agents.length} agents');
        print(' LocationService: Checkout agent search results saved to SharedPreferences with key: lastCheckOUTAgent');
        
        // Call updateUserCheckInStatus after checkout agent search completes
        try {
          final summaryViewModel = getIt<SummaryViewModel>();
          await summaryViewModel.updateUserCheckInStatus();
          print(' LocationService: updateUserCheckInStatus called after checkout agent search');
        } catch (e) {
          print(' LocationService: Error calling updateUserCheckInStatus: $e');
        }
      } else if (result is Left) {
        final error = (result as Left).value;
        print(' LocationService: Checkout agent search failed: ${error.message}');
      }
    } catch (e) {
      print(' LocationService: Error searching checkout agents after location update: $e');
    }
  }

  /// Stop periodic location updates
  void stopPeriodicUpdates() {
    _locationUpdateTimer?.cancel();
    _locationUpdateTimer = null;
    print(' LocationService: Stopped periodic location updates');
  }

  /// Dispose resources
  void dispose() {
    stopPeriodicUpdates();
  }
}

