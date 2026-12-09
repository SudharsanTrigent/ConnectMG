import 'dart:convert';
import 'storage_service.dart';

/// Model class for user data
class UserData {
  final String fullName;
  final String email;
  final String? mobileNumber;
  final String? currentCheckedInAgent;
  final String? currentCheckedInVisitId;
  final String? lastCheckedOutAgent;
  final Map<String, String>? securityTags;

  UserData({
    required this.fullName,
    required this.email,
    this.mobileNumber,
    this.currentCheckedInAgent,
    this.currentCheckedInVisitId,
    this.lastCheckedOutAgent,
    this.securityTags,
  });

  /// Get the first initial of the user's name
  String get initial {
    if (fullName.isNotEmpty) {
      return fullName[0].toUpperCase();
    }
    return '';
  }

  /// Get initials (first letter of first and last name)
  String get initials {
    if (fullName.isNotEmpty) {
      final parts = fullName.trim().split(' ');
      if (parts.length >= 2 && parts[0].isNotEmpty && parts[1].isNotEmpty) {
        return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
      }
      return fullName[0].toUpperCase();
    }
    return '';
  }

  factory UserData.fromJson(Map<String, dynamic> json) {
    // Parse security tags if present
    Map<String, String>? securityTags;
    if (json['security_tags'] != null && json['security_tags'] is Map) {
      securityTags = Map<String, String>.from(
        (json['security_tags'] as Map).map(
          (key, value) => MapEntry(key.toString(), value.toString()),
        ),
      );
    }

    return UserData(
      fullName: json['full_name'] ?? '',
      email: json['email'] ?? '',
      mobileNumber: json['mobile_number'],
      currentCheckedInAgent: json['current_checked_in_agent'],
      currentCheckedInVisitId: json['current_checked_in_visit_id'],
      lastCheckedOutAgent: json['last_checked_out_agent'],
      securityTags: securityTags,
    );
  }
}

/// Service to retrieve user data from shared preferences
class UserDataService {
  final StorageService _storageService;

  static const String _userDataKey = 'user_data';

  UserDataService(this._storageService);

  /// Get current user data from shared preferences
  UserData? getUserData() {
    try {
      final userDataString = _storageService.getString(_userDataKey);
      if (userDataString == null || userDataString.isEmpty) {
        return null;
      }

      final json = jsonDecode(userDataString) as Map<String, dynamic>;
      return UserData.fromJson(json);
    } catch (e) {
      print('Error parsing user data: $e');
      return null;
    }
  }

  /// Get user's full name
  String? getFullName() {
    return getUserData()?.fullName;
  }

  /// Get user's email (prefers dedicated SharedPreferences key, falls back to user_data)
  String? getEmail() {
    final stored = _storageService.getUserEmail();
    if (stored != null && stored.trim().isNotEmpty) {
      return stored.trim();
    }
    final fromUserData = getUserData()?.email;
    if (fromUserData != null && fromUserData.trim().isNotEmpty) {
      return fromUserData.trim();
    }
    return null;
  }

  /// Get user's mobile number (null if not available)
  String? getMobileNumber() {
    return _storageService.getMobileNumber();
  }

  /// Get username used during login
  String? getLoginUsername() {
    return _storageService.getString('login_username');
  }

  /// Get user's initial (first letter of name)
  String getInitial() {
    final userData = getUserData();
    if (userData != null && userData.fullName.isNotEmpty) {
      return userData.initial;
    }
    return '';
  }

  /// Get user's initials (first letter of first and last name)
  String getInitials() {
    final userData = getUserData();
    if (userData != null && userData.fullName.isNotEmpty) {
      return userData.initials;
    }
    return '';
  }
}
