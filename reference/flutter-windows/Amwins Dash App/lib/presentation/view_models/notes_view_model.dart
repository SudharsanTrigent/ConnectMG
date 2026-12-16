import 'dart:convert';
import 'package:flutter/material.dart';
import 'base_view_model.dart';
import '../../data/data_sources/local/agent_access_local_data_source.dart';
import '../../data/data_sources/remote/agent_search_remote_data_source.dart';
import '../../core/services/user_data_service.dart';
import '../../core/services/storage_service.dart';
import '../../core/services/dependency_injection.dart';
import 'summary_view_model.dart';

/// Model for previous notes
class PreviousNote {
  final String user; // NOTES_CREATE_USER
  final String date; // Formatted date from NOTES_CREATE_DATE
  final String time; // Formatted time from NOTES_CREATE_TIME
  final String description; // NOTES_LINES
  final String subject; // NOTES_SUBJECT
  final String reason; // Extracted from NOTES_SUBJECT (after hyphen)
  final IconData icon; // Based on subject type (before hyphen)
  final bool isElevated; // Flag to indicate if note is elevated

  PreviousNote({
    required this.user,
    required this.date,
    required this.time,
    required this.description,
    required this.subject,
    required this.reason,
    required this.icon,
    this.isElevated = false,
  });
}

/// Notes view model
class NotesViewModel extends BaseViewModel {
  String _notesText = '';
  bool _isInitialized = false;
  bool _isElevate = false;
  String _selectedReason = 'Marketing Call';
  String _selectedInteractionType = 'phone';
  List<PreviousNote> _previousNotes = [];
  int _notesAddedWhileCheckedIn = 0; // Track notes added while checked in
  final AgentAccessLocalDataSource _localDataSource;
  final UserDataService _userDataService;
  final StorageService _storageService;
  final AgentSearchRemoteDataSource _remoteDataSource;
  
  // SharedPreferences keys for notes
  static const String _notesSubjectKey = 'notesSubject';
  static const String _notesReasonCodeKey = 'notesReasonCode';
  static const String _lastPlaceViewedIDKey = 'lastPlaceViewedID';
  static const String _elevatedNotesKey = 'elevatedNotes'; // Format: "agentNumber|description"
  
  // Reason options with icons (matching existing application)
  // A = New Appointment/Train
  // B = New Appointment/Follow-up
  // C = Low Volume
  // E = Underwriting Request
  // F = Claims Request
  // G = Loss Ratio
  // H = Agent Request
  // I = Marketing Call
  // J = Other
  static const List<Map<String, dynamic>> reasonOptions = [
    {'value': 'New Appointment/Train', 'code': 'A', 'icon': Icons.star},
    {'value': 'New Appointment/Follow-up', 'code': 'B', 'icon': Icons.refresh},
    {'value': 'Low Volume', 'code': 'C', 'icon': Icons.arrow_drop_down},
    {'value': 'Underwriting Request', 'code': 'E', 'icon': Icons.beach_access},
    {'value': 'Claims Request', 'code': 'F', 'icon': Icons.directions_car},
    {'value': 'Loss Ratio', 'code': 'G', 'icon': Icons.show_chart},
    {'value': 'Agent Request', 'code': 'H', 'icon': Icons.person},
    {'value': 'Marketing Call', 'code': 'I', 'icon': Icons.bookmark},
    {'value': 'Other', 'code': 'J', 'icon': Icons.more_horiz},
  ];
  
  String get notesText => _notesText;
  bool get isInitialized => _isInitialized;
  bool get isElevate => _isElevate;
  String get selectedReason => _selectedReason;
  String get selectedInteractionType => _selectedInteractionType;
  List<PreviousNote> get previousNotes => _previousNotes;
  int get notesAddedWhileCheckedIn => _notesAddedWhileCheckedIn;

  NotesViewModel(
    this._localDataSource,
    this._userDataService,
    this._storageService,
    this._remoteDataSource,
  );

  /// Call this function when the screen loads
  Future<void> onScreenLoad() async {
    try {
      print('NotesViewModel: onScreenLoad called');
      setLoading(true);
      clearError();

      // Initialize default notesSubject and notesReasonCode if not already set
      final existingSubject = _storageService.getString(_notesSubjectKey);
      if (existingSubject == null || existingSubject.isEmpty) {
        _storageService.saveString(_notesSubjectKey, 'TELEPHONE CONTACT');
        print('NotesViewModel: Initialized default notesSubject = "TELEPHONE CONTACT"');
      }
      
      final existingReasonCode = _storageService.getString(_notesReasonCodeKey);
      if (existingReasonCode == null || existingReasonCode.isEmpty) {
        _storageService.saveString(_notesReasonCodeKey, 'I'); // Marketing Call
        print('NotesViewModel: Initialized default notesReasonCode = "I"');
      }

      // Load notes from agent access data
      loadPreviousNotes();
      
      _isInitialized = true;
      setLoading(false);
      notifyListeners();
    } catch (e) {
      print('Error in NotesViewModel.onScreenLoad: $e');
      setError('Failed to load notes: $e');
      setLoading(false);
      notifyListeners();
    }
  }

  /// Load previous notes from AGENT_NOTES array
  void loadPreviousNotes() {
    try {
      _previousNotes.clear();
      
      // Get current agent number to check elevated notes
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      String? currentAgentNumber;
      if (lastPlaceViewedID != null && lastPlaceViewedID.isNotEmpty) {
        if (lastPlaceViewedID.contains(':')) {
          currentAgentNumber = lastPlaceViewedID.split(':').first;
        } else {
          currentAgentNumber = lastPlaceViewedID.trim();
        }
      }
      
      // Load stored elevated notes keys (format: "date|time|user|description" or "agentNumber|description")
      final elevatedNotesKeys = _storageService.getStringList(_elevatedNotesKey);
      
      final jsonData = _localDataSource.getAgentAccessData();
      if (jsonData == null) {
        print('loadPreviousNotes: No agent access data found');
        notifyListeners();
        return;
      }

      final notesArray = jsonData['AGENT_NOTES'];
      if (notesArray == null || (notesArray is List && notesArray.isEmpty)) {
        print('loadPreviousNotes: No notes found in AGENT_NOTES');
        notifyListeners();
        return;
      }

      if (notesArray is! List) {
        print('loadPreviousNotes: AGENT_NOTES is not a list');
        notifyListeners();
        return;
      }


      // Process each note from API
      for (var i = 0; i < notesArray.length; i++) {
        final note = notesArray[i];
        if (note is! Map<String, dynamic>) continue;

        // Filter out SYSTEM and REPORTER notes
        final createUser = note['NOTES_CREATE_USER'] as String? ?? '';
        if (createUser == 'SYSTEM' || createUser == 'REPORTER') {
          continue;
        }

        // Extract note data
        final notesLines = note['NOTES_LINES'] as String? ?? '';
        final notesSubject = note['NOTES_SUBJECT'] as String? ?? '';
        final notesCreateDate = note['NOTES_CREATE_DATE'] as String? ?? '';
        final notesCreateTime = note['NOTES_CREATE_TIME'] as String? ?? '';

        // Format date (YYYYMMDD to long format like "May 3, 2015")
        final formattedDate = _formatDateLong(notesCreateDate);
        
        // Format time (HHMMSS format to "3:31 PM")
        final formattedTime = _formatOSISTime(notesCreateTime);

        // Extract subject type (before the hyphen) for icon
        final subjectType = notesSubject.contains(' - ') 
            ? notesSubject.split(' - ')[0].trim()
            : notesSubject;
        
        // Extract reason code (after the hyphen)
        final reasonCode = notesSubject.contains(' - ') 
            ? notesSubject.split(' - ')[1].trim()
            : '';
        
        // Map reason code to readable text
        final reasonText = _mapReasonCode(reasonCode);
        
        // Get icon based on subject type
        final icon = _getIconFromSubjectType(subjectType);

        // Trim description to match stored format
        final trimmedNotesLines = notesLines.trim();
        
        // Check if this note is elevated by matching user name + description
        // Format: "userName|description" (username stored in lowercase for case-insensitive matching)
        bool isElevated = false;
        
        if (createUser.isNotEmpty && trimmedNotesLines.isNotEmpty) {
          // Normalize username to lowercase for case-insensitive matching
          final createUserLower = createUser.toLowerCase();
          // Create key in format: "userName|description" (with lowercase username)
          final elevatedNoteKey = '$createUserLower|$trimmedNotesLines';
          
          // Check if this key exists in stored elevated notes (case-insensitive comparison)
          // First try exact match
          if (elevatedNotesKeys.contains(elevatedNoteKey)) {
            isElevated = true;
            print('loadPreviousNotes: ✓ MATCH FOUND - Elevated note: "$trimmedNotesLines" (user: $createUser, normalized: $createUserLower)');
          } else {
            // Also check case-insensitive match for stored keys
            for (var storedKey in elevatedNotesKeys) {
              // Check if stored key matches (case-insensitive for username part)
              if (storedKey.contains('|')) {
                final parts = storedKey.split('|');
                if (parts.length >= 2) {
                  final storedUserLower = parts[0].toLowerCase();
                  final storedDesc = parts.sublist(1).join('|'); // Join rest as description
                  
                  // Compare lowercase usernames and descriptions
                  if (storedUserLower == createUserLower && storedDesc.trim() == trimmedNotesLines.trim()) {
                    isElevated = true;
                    print('loadPreviousNotes: ✓ MATCH FOUND (case-insensitive) - Elevated note: "$trimmedNotesLines" (user: $createUser, normalized: $createUserLower)');
                    break;
                  }
                }
              }
            }
            
            // Also check old format for backward compatibility: "date|time|user|description"
            // Match by user name and description (case-insensitive)
            if (!isElevated) {
              for (var storedKey in elevatedNotesKeys) {
                // Extract description from old format key
                final storedDescription = _extractDescriptionFromKey(storedKey);
                if (storedDescription != null && storedDescription.isNotEmpty) {
                  // Check if stored key contains the user name (case-insensitive)
                  final storedKeyLower = storedKey.toLowerCase();
                  final createUserLowerWithSeparators = '|${createUserLower}|';
                  if (storedKeyLower.contains(createUserLowerWithSeparators)) {
                    // Compare trimmed descriptions
                    final storedDescTrimmed = storedDescription.trim();
                    final currentDescTrimmed = trimmedNotesLines.trim();
                    
                    // Handle truncation (first 50 chars) - match the format used in _generateNoteIdentifier
                    final storedDescCompare = storedDescTrimmed.length > 50 
                        ? storedDescTrimmed.substring(0, 50).trim() 
                        : storedDescTrimmed;
                    final currentDescCompare = currentDescTrimmed.length > 50 
                        ? currentDescTrimmed.substring(0, 50).trim() 
                        : currentDescTrimmed;
                    
                    // Match if descriptions are equal (case-sensitive for description, but username already matched case-insensitively)
                    if (storedDescCompare == currentDescCompare) {
                      isElevated = true;
                      print('loadPreviousNotes: ✓ MATCH FOUND (old format, case-insensitive) - Elevated note: "$trimmedNotesLines" (user: $createUser, normalized: $createUserLower)');
                      break;
                    }
                  }
                }
              }
            }
          }
        }

        final previousNote = PreviousNote(
          user: createUser,
          date: formattedDate,
          time: formattedTime,
          description: notesLines,
          subject: notesSubject,
          reason: reasonText,
          icon: icon,
          isElevated: isElevated,
        );

        _previousNotes.add(previousNote);
      }

      // Don't sort - keep notes in their original order from API
      // Only change styling for elevated notes

      print('loadPreviousNotes: Loaded ${_previousNotes.length} total notes');
      notifyListeners();
    } catch (e, stackTrace) {
      print('loadPreviousNotes: Error - $e');
      print('loadPreviousNotes: Stack trace - $stackTrace');
      notifyListeners();
    }
  }
  
  /// Parse date and time for sorting
  // DateTime _parseDateForSort(String date, String time) {
  //   try {
  //     // Parse date in MM/DD/YYYY format
  //     final dateParts = date.split('/');
  //     if (dateParts.length == 3) {
  //       final month = int.parse(dateParts[0]);
  //       final day = int.parse(dateParts[1]);
  //       final year = int.parse(dateParts[2]);
        
  //       // Parse time in "H:MM AM/PM" format
  //       final timeParts = time.split(' ');
  //       final amPm = timeParts[1];
  //       final hourMinute = timeParts[0].split(':');
  //       var hour = int.parse(hourMinute[0]);
  //       final minute = int.parse(hourMinute[1]);
        
  //       if (amPm == 'PM' && hour != 12) hour += 12;
  //       if (amPm == 'AM' && hour == 12) hour = 0;
        
  //       return DateTime(year, month, day, hour, minute);
  //     }
  //   } catch (e) {
  //     print('_parseDateForSort: Error parsing date/time: $e');
  //   }
  //   return DateTime.now();
  // }

  /// Format date from YYYYMMDD format to MM/DD/YYYY format (e.g., "12/22/2025")
  String _formatDateLong(String? dateStr) {
    if (dateStr == null || dateStr.isEmpty || dateStr == '00000000' || dateStr == '99999999') {
      return '';
    }
    
    try {
      if (dateStr.length == 8) {
        final year = int.parse(dateStr.substring(0, 4));
        final month = int.parse(dateStr.substring(4, 6));
        final day = int.parse(dateStr.substring(6, 8));
        
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          return '${month.toString().padLeft(2, '0')}/${day.toString().padLeft(2, '0')}/$year';
        }
      }
    } catch (e) {
      print('_formatDateLong: Error formatting date $dateStr - $e');
    }
    return '';
  }

  /// Format OSIS time from HHMMSS format to "12:30 PM" format (no leading zero for hours)
  String _formatOSISTime(String? timeStr) {
    if (timeStr == null || timeStr.isEmpty || timeStr.length < 6) {
      return '';
    }
    
    try {
      // Extract hours and minutes (first 4 digits: HHMM)
      final hours = int.parse(timeStr.substring(0, 2));
      final minutes = int.parse(timeStr.substring(2, 4));
      
      // Convert to 12-hour format
      final hour12 = hours > 12 ? hours - 12 : (hours == 0 ? 12 : hours);
      final amPm = hours >= 12 ? 'PM' : 'AM';
      
      // No leading zero for hours (e.g., "12:30 PM" not "12:30 PM")
      return '$hour12:${minutes.toString().padLeft(2, '0')} $amPm';
    } catch (e) {
      print('_formatOSISTime: Error formatting time $timeStr - $e');
    }
    return '';
  }

  /// Map reason code to readable text (matching existing application)
  /// A = New Appointment/Train
  /// B = New Appointment/Follow-up
  /// C = Low Volume
  /// D = ---not used in agent section--
  /// E = Underwriting Request
  /// F = Claims Request
  /// G = Loss Ratio
  /// H = Agent Request
  /// I = Marketing Call
  /// J = Other
  String _mapReasonCode(String code) {
    switch (code) {
      case 'A':
        return 'New Appointment/Train';
      case 'B':
        return 'New Appointment/Follow-up';
      case 'C':
        return 'Low Volume';
      case 'E':
        return 'Underwriting Request';
      case 'F':
        return 'Claims Request';
      case 'G':
        return 'Loss Ratio';
      case 'H':
        return 'Agent Request';
      case 'I':
        return 'Marketing Call';
      case 'J':
        return 'Other';
      default:
        return 'Other';
    }
  }

  /// Get icon based on subject type (before hyphen)
  IconData _getIconFromSubjectType(String subjectType) {
    switch (subjectType.toUpperCase()) {
      case 'EMAIL CONTACT':
        return Icons.email;
      case 'TELEPHONE CONTACT':
        return Icons.phone;
      case 'PERSONAL CONTACT (CSR)':
        return Icons.group;
      case 'PERSONAL CONTACT (AGT)':
        return Icons.person;
      case 'ELECTRONIC CONTACT':
        return Icons.email;
      default:
        return Icons.note;
    }
  }

  /// Map reason text to code (reverse of _mapReasonCode)
  /// Matches existing application reason codes
  /// A = New Appointment/Train
  /// B = New Appointment/Follow-up
  /// C = Low Volume
  /// E = Underwriting Request
  /// F = Claims Request
  /// G = Loss Ratio
  /// H = Agent Request
  /// I = Marketing Call
  /// J = Other
  String _mapReasonToCode(String reason) {
    switch (reason) {
      case 'New Appointment/Train':
        return 'A';
      case 'New Appointment/Follow-up':
        return 'B';
      case 'Low Volume':
        return 'C';
      case 'Underwriting Request':
        return 'E';
      case 'Claims Request':
        return 'F';
      case 'Loss Ratio':
        return 'G';
      case 'Agent Request':
        return 'H';
      case 'Marketing Call':
        return 'I';
      case 'Other':
        return 'J';
      default:
        return 'J'; // Default to 'Other'
    }
  }

  /// Get subject type string from interaction type
  // String _getSubjectTypeFromInteractionType(String interactionType) {
  //   switch (interactionType) {
  //     case 'email':
  //       return 'EMAIL CONTACT';
  //     case 'phone':
  //       return 'TELEPHONE CONTACT';
  //     case 'onsite_csr':
  //       return 'PERSONAL CONTACT (CSR)';
  //     case 'onsite_owner':
  //       return 'PERSONAL CONTACT (AGT)';
  //     default:
  //       return 'ELECTRONIC CONTACT';
  //   }
  // }

  /// Get icon from interaction type
  // IconData _getIconFromInteractionType(String interactionType) {
  //   switch (interactionType) {
  //     case 'email':
  //       return Icons.email;
  //     case 'phone':
  //       return Icons.phone;
  //     case 'onsite_csr':
  //       return Icons.group;
  //     case 'onsite_owner':
  //       return Icons.person;
  //     default:
  //       return Icons.note;
  //   }
  // }

  /// Generate a unique identifier for a note
  /// Uses date, time, user, and description to create a unique key
  // String _generateNoteIdentifier(String date, String time, String user, String description) {
  //   // Trim description first, then use first 50 characters to keep identifier reasonable length
  //   final trimmedDesc = description.trim();
  //   final descSnippet = trimmedDesc.length > 50 ? trimmedDesc.substring(0, 50) : trimmedDesc;
  //   // Combine all parts with a separator
  //   return '$date|$time|$user|$descSnippet';
  // }
  
  /// Extract description from a stored elevated note key
  /// Format: "date|time|user|description"
  String? _extractDescriptionFromKey(String key) {
    final parts = key.split('|');
    if (parts.length >= 4) {
      // Join everything after the third part (user) as description
      return parts.sublist(3).join('|').trim();
    }
    return null;
  }

  /// Update notes text
  void updateNotes(String text) {
    _notesText = text;
    notifyListeners();
  }

  /// Update elevate checkbox
  void updateElevate(bool value) {
    _isElevate = value;
    notifyListeners();
  }

  /// Update selected reason
  void updateReason(String reason) {
    _selectedReason = reason;
    
    // Store notesReasonCode in SharedPreferences
    final reasonCode = _mapReasonToCode(reason);
    _storageService.saveString(_notesReasonCodeKey, reasonCode);
    print('updateReason: Stored notesReasonCode = "$reasonCode" for reason "$reason"');
    
    notifyListeners();
  }

  /// Update selected interaction type
  void updateInteractionType(String type) {
    _selectedInteractionType = type;
    
    // Store notesSubject in SharedPreferences based on interaction type
    String notesSubject;
    switch (type) {
      case 'phone':
        notesSubject = 'TELEPHONE CONTACT';
        break;
      case 'email':
        notesSubject = 'EMAIL CONTACT';
        break;
      case 'onsite_csr':
        notesSubject = 'PERSONAL CONTACT (CSR)';
        break;
      case 'onsite_owner':
        notesSubject = 'PERSONAL CONTACT (AGT)';
        break;
      default:
        notesSubject = 'TELEPHONE CONTACT';
    }
    
    _storageService.saveString(_notesSubjectKey, notesSubject);
    print('updateInteractionType: Stored notesSubject = "$notesSubject"');
    
    notifyListeners();
  }

  /// Save notes
  Future<void> saveNotes() async {
    try {
      setLoading(true);
      clearError();

      // Capture description and elevate flag at the very beginning before any async operations
      final noteDescription = _notesText.trim();
      final isElevateChecked = _isElevate;
      final currentUser = _userDataService.getLoginUsername() ?? 'USER';

      // Validate notes text
      if (noteDescription.isEmpty) {
        setError('Please enter a note');
        setLoading(false);
        notifyListeners();
        return;
      }
      
      print('saveNotes: Captured at start - description: "$noteDescription", elevate: $isElevateChecked, user: $currentUser');

      // Get agent number from lastPlaceViewedID
      var lastPlaceViewedID = _storageService.getString(_lastPlaceViewedIDKey);
      if (lastPlaceViewedID == null || lastPlaceViewedID.isEmpty) {
        setError('Agent number not found');
        setLoading(false);
        notifyListeners();
        return;
      }

      // Extract agent number (part before the colon)
      String agentNumber;
      if (lastPlaceViewedID.contains(':')) {
        agentNumber = lastPlaceViewedID.split(':').first;
      } else {
        agentNumber = lastPlaceViewedID.trim();
      }

      if (agentNumber.isEmpty) {
        setError('Could not extract agent number');
        setLoading(false);
        notifyListeners();
        return;
      }

      // Get notesSubject and notesReasonCode from SharedPreferences
      final notesSubject = _storageService.getString(_notesSubjectKey) ?? 'TELEPHONE CONTACT';
      final notesReasonCode = _storageService.getString(_notesReasonCodeKey) ?? 'J';
      
      // Create dynamic subject: "PERSONAL CONTACT (CSR) - I"
      final dynSubject = '$notesSubject - $notesReasonCode';
      
      // Create note object (use captured description)
      final noteToAddObject = <String, String>{
        'NOTES_AUTHOR': currentUser,
        'NOTES_SUBJECT': dynSubject,
        'NOTES_LINES': noteDescription,
      };

      print('saveNotes: Agent number = $agentNumber');
      print('saveNotes: Notes subject = $notesSubject');
      print('saveNotes: Notes reason code = $notesReasonCode');
      print('saveNotes: Dynamic subject = $dynSubject');
      print('saveNotes: Note object = $noteToAddObject');

      // Prepare API payload
      final noteDataJson = jsonEncode(noteToAddObject);
      final apiPayload = <String, String>{
        'action': 'agentUpdate',
        'agent_number': agentNumber,
        'new_contact': noteDataJson,
      };
      
      print('saveNotes: API Payload = $apiPayload');
      print('saveNotes: new_contact JSON = $noteDataJson');

      // Call API to save note
      await _remoteDataSource.addAgentNote(
        agentNumber: agentNumber,
        noteData: noteToAddObject,
      );
      
      print('saveNotes: API call successful, refreshing agent data...');
      
      // After API success, refresh agent data to get updated notes
      try {
        final summaryViewModel = getIt<SummaryViewModel>();
        await summaryViewModel.refreshAgentData();
        print('saveNotes: Refreshed agent data after API success');
      } catch (e) {
        print('saveNotes: Error refreshing agent data: $e');
      }
      
      // If elevate is checked, store user name + description in SharedPreferences
      if (isElevateChecked) {
        if (noteDescription.isEmpty) {
          print('saveNotes: WARNING - Elevate is checked but description is empty!');
        } else {
          // Store in format: "userName|description" (username in lowercase for case-insensitive matching)
          final currentUserLower = currentUser.toLowerCase();
          final elevatedNoteKey = '$currentUserLower|$noteDescription';
          
          final elevatedNotes = _storageService.getStringList(_elevatedNotesKey);
          if (!elevatedNotes.contains(elevatedNoteKey)) {
            elevatedNotes.add(elevatedNoteKey);
            await _storageService.saveStringList(_elevatedNotesKey, elevatedNotes);
            print('saveNotes: ✓ Stored elevated note key: "$elevatedNoteKey" (username normalized to lowercase)');
            print('saveNotes: Total elevated notes: ${elevatedNotes.length}');
          } else {
            print('saveNotes: Elevated note key already exists: "$elevatedNoteKey"');
          }
        }
      }
      
      // Clear notes text and elevate flag after saving
      _notesText = '';
      _isElevate = false;
      
      // Check if user was checked in when adding this note
      try {
        final summaryViewModel = getIt<SummaryViewModel>();
        if (summaryViewModel.isCheckedIn) {
          _notesAddedWhileCheckedIn++;
          print('saveNotes: Note added while checked in. Total: $_notesAddedWhileCheckedIn');
        }
      } catch (e) {
        print('saveNotes: Error checking check-in status: $e');
      }
      
      // Reload notes to show the newly added note from API
      loadPreviousNotes();

      setLoading(false);
      notifyListeners();
    } catch (e) {
      print('Error saving notes: $e');
      setError('Failed to save notes: $e');
      setLoading(false);
      notifyListeners();
    }
  }


  /// Reset the counter for notes added while checked in
  void resetNotesAddedWhileCheckedIn() {
    _notesAddedWhileCheckedIn = 0;
    notifyListeners();
  }

  /// Dispose resources
  @override
  void dispose() {
    // Clean up any resources if needed
    super.dispose();
  }
}


