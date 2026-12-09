import 'package:shared_preferences/shared_preferences.dart';
import '../errors/exceptions.dart';

/// Storage service for local data persistence
class StorageService {
  final SharedPreferences _prefs;

  StorageService(this._prefs);

  /// Save string value
  Future<void> saveString(String key, String value) async {
    try {
      await _prefs.setString(key, value);
    } catch (e) {
      throw CacheException('Failed to save string: $e');
    }
  }

  /// Get string value
  String? getString(String key) {
    try {
      return _prefs.getString(key);
    } catch (e) {
      throw CacheException('Failed to get string: $e');
    }
  }

  /// Save bool value
  Future<void> saveBool(String key, bool value) async {
    try {
      await _prefs.setBool(key, value);
    } catch (e) {
      throw CacheException('Failed to save bool: $e');
    }
  }

  /// Get bool value
  bool? getBool(String key) {
    try {
      return _prefs.getBool(key);
    } catch (e) {
      throw CacheException('Failed to get bool: $e');
    }
  }

  /// Save int value
  Future<void> saveInt(String key, int value) async {
    try {
      await _prefs.setInt(key, value);
    } catch (e) {
      throw CacheException('Failed to save int: $e');
    }
  }

  /// Get int value
  int? getInt(String key) {
    try {
      return _prefs.getInt(key);
    } catch (e) {
      throw CacheException('Failed to get int: $e');
    }
  }

  /// Remove value
  Future<void> remove(String key) async {
    try {
      await _prefs.remove(key);
    } catch (e) {
      throw CacheException('Failed to remove value: $e');
    }
  }

  /// Save string list value
  Future<void> saveStringList(String key, List<String> value) async {
    try {
      await _prefs.setStringList(key, value);
    } catch (e) {
      throw CacheException('Failed to save string list: $e');
    }
  }

  /// Get string list value
  List<String> getStringList(String key) {
    try {
      return _prefs.getStringList(key) ?? [];
    } catch (e) {
      throw CacheException('Failed to get string list: $e');
    }
  }

  /// Clear all values
  Future<void> clear() async {
    try {
      await _prefs.clear();
    } catch (e) {
      throw CacheException('Failed to clear storage: $e');
    }
  }

  /// Save app version
  Future<void> saveAppVersion(String version) async {
    await saveString('app_version', version);
  }

  /// Get app version
  String? getAppVersion() {
    return getString('app_version');
  }

  /// Check if app version has changed and perform migration if needed
  /// This should be called on app startup to clear old data when version changes
  /// [currentVersion] - The current app version (e.g., '1.0.6')
  /// [keysToPreserve] - Keys to preserve during migration (same as logout)
  Future<bool> checkAndMigrateVersion(String currentVersion, List<String> keysToPreserve) async {
    try {
      final storedVersion = getAppVersion();
      
      // If no version stored, this is first install or very old version
      // Save current version and don't clear data (user might be logged in)
      if (storedVersion == null || storedVersion.isEmpty) {
        await saveAppVersion(currentVersion);
        print('StorageService: First install or no version stored. Saved version: $currentVersion');
        return false;
      }
      
      // If versions match, no migration needed
      if (storedVersion == currentVersion) {
        print('StorageService: Version matches ($currentVersion). No migration needed.');
        return false;
      }
      
      // Version has changed - perform migration
      print('StorageService: Version changed from $storedVersion to $currentVersion. Performing migration...');
      
      // Clear all keys except preserved ones
      await clearAllKeysExcept(keysToPreserve);
      
      // Save new version
      await saveAppVersion(currentVersion);
      
      print('StorageService: ✓ Migration completed. New version saved: $currentVersion');
      return true;
    } catch (e) {
      print('StorageService: ✗ Error during version migration: $e');
      // Save current version anyway to prevent repeated failures
      try {
        await saveAppVersion(currentVersion);
      } catch (saveError) {
        print('StorageService: ✗ Failed to save version after migration error: $saveError');
      }
      throw CacheException('Failed to migrate version: $e');
    }
  }

  /// Save mobile number
  Future<void> saveMobileNumber(String mobileNumber) async {
    await saveString('mobile_number', mobileNumber);
  }

  /// Get mobile number
  String? getMobileNumber() {
    return getString('mobile_number');
  }

  /// Remove mobile number
  Future<void> removeMobileNumber() async {
    await remove('mobile_number');
  }

  /// Save user email (for client-side mailto drafts)
  Future<void> saveUserEmail(String email) async {
    await saveString('user_email', email.trim());
  }

  /// Get user email
  String? getUserEmail() {
    return getString('user_email');
  }

  /// Remove user email
  Future<void> removeUserEmail() async {
    await remove('user_email');
  }

  /// Clear last closest agent data
  Future<void> clearLastClosestAgent() async {
    await remove('lastClosestAgent');
  }

  /// Clear last checkout agent data
  Future<void> clearLastCheckoutAgent() async {
    await remove('lastCheckOUTAgent');
  }

  /// Clear agent access data (used in summary screen)
  Future<void> clearAgentAccessData() async {
    // Remove both with and without prefix for backward compatibility
    await remove('flutter.jsonOSISAgentData');
    await remove('jsonOSISAgentData');
  }

  /// Clear last place viewed ID (forces fresh agent data fetch)
  Future<void> clearLastPlaceViewedID() async {
    await remove('lastPlaceViewedID');
  }

  /// Clear recently viewed agents for both TX and FL
  Future<void> clearRecentlyViewedAgents() async {
    await remove('recentlyViewedAgentsTX');
    await remove('recentlyViewedAgentsFL');
  }

  /// Call plan scheduler data key prefix (suffix is username).
  /// Full key: call_plan_scheduler_<username>
  static String callPlanSchedulerKey(String? username) {
    if (username == null || username.isEmpty) return '';
    return 'call_plan_scheduler_$username';
  }

  /// Clear persisted call plan scheduler data for the given user.
  /// Call when user enters call_plan_screen or when they tap Optimize Routes.
  Future<void> clearCallPlanSchedulerData(String? username) async {
    final key = callPlanSchedulerKey(username);
    if (key.isEmpty) return;
    await remove(key);
  }

  /// Clear all storage keys individually except the specified keys to preserve
  /// This is more reliable than clearExcept as it explicitly deletes each key
  /// [keysToPreserve] - List of keys that should NOT be deleted
  Future<void> clearAllKeysExcept(List<String> keysToPreserve) async {
    try {
      print('StorageService: Starting individual key deletion (preserving: ${keysToPreserve.join(", ")})');
      
      // Normalize preserve keys: remove 'flutter.' prefix if present
      final Set<String> normalizedPreserveKeys = keysToPreserve.map((key) {
        return key.startsWith('flutter.') ? key.substring(8) : key;
      }).toSet();
      
      // Create set to check both with and without prefix
      final Set<String> preserveKeysToCheck = {};
      for (final key in normalizedPreserveKeys) {
        preserveKeysToCheck.add(key);
        preserveKeysToCheck.add('flutter.$key');
      }
      
      // Comprehensive list of all keys used in the application
      final List<String> allAppKeys = [
        // Authentication keys
        'auth_token',
        'remember_me',
        'user_data',
        'login_username',
        'password',
        'auth',
        'osis_username',
        'username',
        'fullname',
        'userID',
        
        // Location keys
        'user_latitude',
        'user_longitude',
        'location_last_update',
        
        // Agent search keys
        'lastClosestAgent',
        'lastCheckOUTAgent',
        
        // Agent access keys
        'flutter.jsonOSISAgentData',
        'jsonOSISAgentData',
        
        // Last place viewed
        'lastPlaceViewedID',
        
        // Recently viewed agents
        'recentlyViewedAgentsTX',
        'recentlyViewedAgentsFL',
        
        // Mobile number
        'mobile_number',

        // User email (mailto drafts)
        'user_email',
        
        // Call plan build keys
        'call_plan_build_results',
        'call_plan_selected_start_date',
        'call_plan_selected_end_date',
        'call_plan_search_latitude',
        'call_plan_search_longitude',
        'call_plan_search_name',
        'call_plan_tableview_origin',
        'call_plan_flow_mode',
        'call_plan_table_selected_day',
        
        // Call plan work keys
        'call_plan_work_week_start',
        'call_plan_work_checked_agents',
        'call_plan_work_week_agents',
        'callPlanWorkCheckListDate',
        
        // Notes keys
        'notesSubject',
        'notesReasonCode',
        
        // Prospects (old format - will be migrated)
        'prospectData',
        // Prospects (new format - file-based)
        'prospectData_files',
        'prospectData_selected',
        
        // Server state
        'server_state',
        
        // Call plan work data
        'jsonOSISCallPlanWorkData',
        
        // Check-in/check-out related
        'outOfGeoFenceRangeCount',
        'lastCheckInDateTime',
        
        // App version (should be preserved during migration)
        'app_version',
      ];
      
      int deletedCount = 0;
      int preservedCount = 0;
      
      // Delete each key individually
      for (final key in allAppKeys) {
        // Check if this key should be preserved (with or without flutter prefix)
        bool shouldPreserve = preserveKeysToCheck.contains(key) || 
                             preserveKeysToCheck.contains(key.startsWith('flutter.') ? key.substring(8) : key);
        
        if (!shouldPreserve) {
          try {
            await remove(key);
            // Also try removing with flutter prefix if it exists
            if (!key.startsWith('flutter.')) {
              await remove('flutter.$key');
            }
            deletedCount++;
            print('StorageService: ✓ Deleted key: $key');
          } catch (e) {
            print('StorageService: ⚠ Error deleting key $key: $e');
          }
        } else {
          preservedCount++;
          print('StorageService: ⊙ Preserved key: $key');
        }
      }
      
      // Also get all keys from SharedPreferences and delete any that aren't in our list
      // This catches any keys we might have missed
      final allKeys = _prefs.getKeys();
      for (final key in allKeys) {
        // Check if this key should be preserved
        final keyWithoutPrefix = key.startsWith('flutter.') ? key.substring(8) : key;
        bool shouldPreserve = preserveKeysToCheck.contains(key) || 
                             preserveKeysToCheck.contains(keyWithoutPrefix);
        
        // Also preserve prospect data keys (dynamic file-based keys)
        if (!shouldPreserve && keyWithoutPrefix.startsWith('prospectData_')) {
          shouldPreserve = true;
        }
        
        if (!shouldPreserve) {
          // Check if it's not in our known list (might be a dynamic key)
          bool isKnownKey = allAppKeys.contains(key) || 
                           allAppKeys.contains(keyWithoutPrefix) ||
                           key.startsWith('flutter.') && allAppKeys.contains(key.substring(8));
          
          if (!isKnownKey) {
            try {
              await _prefs.remove(key);
              deletedCount++;
              print('StorageService: ✓ Deleted unknown key: $key');
            } catch (e) {
              print('StorageService: ⚠ Error deleting unknown key $key: $e');
            }
          }
        } else if (keyWithoutPrefix.startsWith('prospectData_')) {
          preservedCount++;
          print('StorageService: ⊙ Preserved prospect data key: $key');
        }
      }
      
      print('StorageService: ✓ Individual key deletion completed');
      print('StorageService: Deleted $deletedCount keys, preserved $preservedCount keys');
    } catch (e) {
      print('StorageService: ✗ Error in clearAllKeysExcept: $e');
      throw CacheException('Failed to clear storage keys: $e');
    }
  }

  /// Clear all values except the specified keys
  /// Preserves the values for the keys in the [keysToPreserve] list
  /// Handles keys with or without 'flutter.' prefix automatically
  Future<void> clearExcept(List<String> keysToPreserve) async {
    try {
      // Get all keys from SharedPreferences
      final allKeys = _prefs.getKeys();
      print('StorageService: Total keys before clear: ${allKeys.length}');
      print('StorageService: All keys: ${allKeys.toList()}');
      
      // Normalize preserve keys: remove 'flutter.' prefix if present
      final Set<String> normalizedPreserveKeys = keysToPreserve.map((key) {
        return key.startsWith('flutter.') ? key.substring(8) : key;
      }).toSet();
      
      // Create sets to check both with and without prefix
      final Set<String> preserveKeysToCheck = {};
      for (final key in normalizedPreserveKeys) {
        preserveKeysToCheck.add(key);
        preserveKeysToCheck.add('flutter.$key');
      }
      
      print('StorageService: Keys to preserve: ${normalizedPreserveKeys.toList()}');
      print('StorageService: Keys to check (with/without prefix): ${preserveKeysToCheck.toList()}');
      
      // Store the values we want to preserve
      final Map<String, dynamic> preservedValues = {};
      
      // Find and preserve values for the specified keys
      for (final preserveKey in normalizedPreserveKeys) {
        dynamic foundValue;
        String? actualKey;
        
        // Try to find the key with 'flutter.' prefix first (most common case in SharedPreferences)
        final keyWithPrefix = 'flutter.$preserveKey';
        if (allKeys.contains(keyWithPrefix)) {
          actualKey = keyWithPrefix;
        } 
        // Then try without prefix
        else if (allKeys.contains(preserveKey)) {
          actualKey = preserveKey;
        }
        
        if (actualKey != null) {
          // Try to get the value by checking each type in order
          String? stringValue = _prefs.getString(actualKey);
          if (stringValue != null) {
            foundValue = stringValue;
          } else {
            List<String>? stringListValue = _prefs.getStringList(actualKey);
            if (stringListValue != null) {
              foundValue = stringListValue;
            } else {
              int? intValue = _prefs.getInt(actualKey);
              if (intValue != null) {
                foundValue = intValue;
              } else {
                bool? boolValue = _prefs.getBool(actualKey);
                if (boolValue != null) {
                  foundValue = boolValue;
                } else {
                  double? doubleValue = _prefs.getDouble(actualKey);
                  if (doubleValue != null) {
                    foundValue = doubleValue;
                  }
                }
              }
            }
          }
          
          if (foundValue != null) {
            // Store with the normalized key (without prefix)
            preservedValues[preserveKey] = foundValue;
            print('StorageService: ✓ Found and will preserve: $actualKey -> $preserveKey (type: ${foundValue.runtimeType})');
          } else {
            print('StorageService: ⚠ Key $actualKey exists but has null value');
          }
        } else {
          print('StorageService: ⚠ Key $preserveKey not found in SharedPreferences (checked: $keyWithPrefix and $preserveKey)');
        }
      }
      
      // Delete all keys that are NOT in the preserve list
      int deletedCount = 0;
      for (final key in allKeys) {
        // Check if this key should be preserved
        // A key should be preserved if it matches any of the preserve keys (with or without prefix)
        bool shouldPreserve = preserveKeysToCheck.contains(key);
        
        if (!shouldPreserve) {
          final removed = await _prefs.remove(key);
          if (removed) {
            deletedCount++;
            print('StorageService: ✓ Deleted key: $key');
          } else {
            print('StorageService: ⚠ Failed to delete key: $key');
          }
        } else {
          print('StorageService: ⊙ Preserving key: $key');
        }
      }
      
      print('StorageService: ✓ Deleted $deletedCount keys from SharedPreferences');
      
      // Restore the preserved values using normalized keys (without prefix)
      // Flutter's SharedPreferences will automatically add 'flutter.' prefix when saving
      for (final entry in preservedValues.entries) {
        final key = entry.key;
        final value = entry.value;
        
        try {
          if (value is String) {
            await _prefs.setString(key, value);
          } else if (value is List<String>) {
            await _prefs.setStringList(key, value);
          } else if (value is int) {
            await _prefs.setInt(key, value);
          } else if (value is bool) {
            await _prefs.setBool(key, value);
          } else if (value is double) {
            await _prefs.setDouble(key, value);
          }
          print('StorageService: ✓ Restored preserved key: $key');
        } catch (e) {
          print('StorageService: ✗ Error restoring key $key: $e');
        }
      }
      
      // Verify final state
      final remainingKeys = _prefs.getKeys();
      print('StorageService: clearExcept completed.');
      print('StorageService: Remaining keys: ${remainingKeys.length}');
      print('StorageService: Remaining keys: ${remainingKeys.toList()}');
      print('StorageService: Expected preserved keys: ${normalizedPreserveKeys.toList()}');
      
      // Verify that preserved keys exist (they should have 'flutter.' prefix now)
      for (final preserveKey in normalizedPreserveKeys) {
        final keyWithPrefix = 'flutter.$preserveKey';
        if (remainingKeys.contains(keyWithPrefix)) {
          print('StorageService: ✓ Verified preserved key exists: $keyWithPrefix');
        } else if (remainingKeys.contains(preserveKey)) {
          print('StorageService: ✓ Verified preserved key exists: $preserveKey');
        } else {
          print('StorageService: ✗ WARNING: Preserved key not found after restore: $preserveKey');
        }
      }
    } catch (e) {
      print('StorageService: ✗ Error in clearExcept: $e');
      print('StorageService: Stack trace: ${StackTrace.current}');
      throw CacheException('Failed to clear storage except preserved keys: $e');
    }
  }
}
