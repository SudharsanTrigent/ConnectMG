// import 'package:flutter/material.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/user_data_service.dart';
import 'base_view_model.dart';

/// Profile view model for handling user profile and logout
class ProfileViewModel extends BaseViewModel {
  final StorageService _storageService;
  final UserDataService _userDataService;

  ProfileViewModel(this._storageService, this._userDataService);

  /// Get user's full name from stored data
  String get userName {
    final fullName = _userDataService.getFullName();
    if (fullName != null && fullName.isNotEmpty) {
      return fullName;
    }
    return '';
  }

  /// Get user's email from stored data
  String get userEmail {
    final email = _userDataService.getEmail();
    if (email != null && email.isNotEmpty) {
      return email;
    }
    return '';
  }

  /// Get user's initial for avatar (first letter of name)
  /// If name is "Joe" -> "J", if name is "Ruby" -> "R"
  String get userInitials {
    final initial = _userDataService.getInitial();
    if (initial.isNotEmpty) {
      return initial;
    }
    return '';
  }

  /// Get user's mobile number (null if not available)
  String? get mobileNumber {
    return _userDataService.getMobileNumber();
  }

  /// Update mobile number
  Future<void> updateMobileNumber(String mobileNumber) async {
    try {
      setLoading(true);
      await _storageService.saveMobileNumber(mobileNumber);
      notifyListeners(); // Notify listeners to refresh UI
      setLoading(false);
    } catch (e) {
      setError('Failed to update mobile number: $e');
      setLoading(false);
    }
  }

  /// Update user email (used as mailto From address)
  Future<void> updateUserEmail(String email) async {
    try {
      setLoading(true);
      await _storageService.saveUserEmail(email.trim());
      notifyListeners();
      setLoading(false);
    } catch (e) {
      setError('Failed to update email: $e');
      setLoading(false);
    }
  }

  /// Logout and clear all stored data except elevatedNotes, callPlanWorkCheckListVisitedArray, prospectData, and app_version
  /// Uses individual key deletion instead of clearExcept for better reliability
  /// app_version is preserved because it's app-level metadata needed for version migration
  Future<void> logout() async {
    try {
      setLoading(true);
      
      // Clear all keys individually except the ones we want to preserve
      // This is more reliable than clearExcept as it explicitly deletes each key
      // Note: prospectData_* keys are automatically preserved by clearAllKeysExcept
      await _storageService.clearAllKeysExcept([
        'elevatedNotes',
        'callPlanWorkCheckListVisitedArray',
        'prospectData_files',
        'prospectData_selected',
        'prospectData', // Keep for backward compatibility during migration
        'app_version', // Preserve app version for migration tracking
      ]);
      
      setLoading(false);
    } catch (e) {
      setError('Failed to logout: $e');
      setLoading(false);
    }
  }
}
