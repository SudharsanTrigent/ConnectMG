import 'dart:convert';

import '../../data/repositories/prospect_upload_repository_impl.dart' as repo;
import '../../domain/entities/prospect_entity.dart';
import '../../domain/usecases/pick_and_parse_prospects_usecase.dart';
import '../../core/services/storage_service.dart';
import 'base_view_model.dart';

class ProspectsViewModel extends BaseViewModel {
  final PickAndParseProspectsUseCase _pickAndParseUseCase;
  final StorageService _storageService;

  static const String _filesListKey = 'prospectData_files';
  static const String _selectedFileKey = 'prospectData_selected';
  static String _getFileStorageKey(String fileName) => 'prospectData_$fileName';

  ProspectsViewModel(this._pickAndParseUseCase, this._storageService);

  List<ProspectEntity> _prospects = [];
  List<ProspectEntity> _originalProspects = [];
  List<ProspectEntity> get prospects => _prospects;
  List<String> _uploadedFiles = [];
  List<String> get uploadedFiles => List.unmodifiable(_uploadedFiles);
  String? _selectedFileName;
  String? get selectedFileName => _selectedFileName;
  bool? _agencySortOrder; // null = no sort, true = ascending, false = descending
  bool? get agencySortOrder => _agencySortOrder;
  bool get isSortedAsc => _agencySortOrder == true; // Keep for backward compatibility
  bool? _citySortOrder; // null = no sort, true = ascending, false = descending
  bool? _zipSortOrder; // null = no sort, true = ascending, false = descending
  bool? _countySortOrder; // null = no sort, true = ascending, false = descending
  bool? get citySortOrder => _citySortOrder;
  bool? get zipSortOrder => _zipSortOrder;
  bool? get countySortOrder => _countySortOrder;
  String _searchQuery = '';
  int _pageSize = 10; // Default to 10
  int _currentPage = 1;
  static const int _allPageSize = -1; // Special value to represent "All"

  int get pageSize => _pageSize;
  bool get isShowingAll => _pageSize == _allPageSize;
  int get currentPage => _currentPage;
  int get totalCount => _effectiveProspects.length;
  int get totalPages {
    if (_effectiveProspects.isEmpty) return 1;
    if (_pageSize == _allPageSize) return 1;
    return ((_effectiveProspects.length - 1) ~/ _pageSize) + 1;
  }

  List<ProspectEntity> get pagedProspects {
    if (_effectiveProspects.isEmpty) return [];
    if (_pageSize == _allPageSize) {
      return _effectiveProspects;
    }
    final start = (_currentPage - 1) * _pageSize;
    if (start >= _effectiveProspects.length) return [];
    final end = (start + _pageSize).clamp(0, _effectiveProspects.length);
    return _effectiveProspects.sublist(start, end);
  }

  /// Clear prospects for the currently selected file
  Future<void> clearProspects() async {
    if (_selectedFileName == null) return;
    
    setLoading(false);
    _prospects = [];
    _originalProspects = [];
    _agencySortOrder = null;
    _citySortOrder = null;
    _zipSortOrder = null;
    _countySortOrder = null;
    _searchQuery = '';
    _currentPage = 1;
    _pageSize = 10;
    
    // Remove the file's data
    await _storageService.remove(_getFileStorageKey(_selectedFileName!));
    
    // Remove from files list
    _uploadedFiles.remove(_selectedFileName!);
    await _saveFilesList();
    
    // If this was the selected file, clear selection or select another file
    if (_uploadedFiles.isEmpty) {
      _selectedFileName = null;
      await _storageService.remove(_selectedFileKey);
    } else {
      // Select the first available file
      _selectedFileName = _uploadedFiles.first;
      await _storageService.saveString(_selectedFileKey, _selectedFileName!);
      await _loadFileData(_selectedFileName!);
    }
    
    clearError();
    notifyListeners();
  }

  /// Load the list of uploaded files and restore selected file
  Future<void> loadStoredProspects() async {
    // Check for old format data and migrate if needed
    await _migrateOldDataIfNeeded();
    
    // Load files list
    _uploadedFiles = _storageService.getStringList(_filesListKey);
    
    // Load selected file name
    _selectedFileName = _storageService.getString(_selectedFileKey);
    
    // If no selected file but files exist, select the first one
    if (_selectedFileName == null && _uploadedFiles.isNotEmpty) {
      _selectedFileName = _uploadedFiles.first;
      await _storageService.saveString(_selectedFileKey, _selectedFileName!);
    }
    
    // Load data for selected file
    if (_selectedFileName != null && _uploadedFiles.contains(_selectedFileName)) {
      await _loadFileData(_selectedFileName!);
    } else {
      _prospects = [];
      _originalProspects = [];
      _selectedFileName = null;
    }
    
    notifyListeners();
  }

  /// Migrate old format data (single 'prospectData' key) to new format (per-file keys)
  Future<void> _migrateOldDataIfNeeded() async {
    const oldKey = 'prospectData';
    final oldData = _storageService.getString(oldKey);
    
    // If old data exists and new format doesn't, migrate it
    if (oldData != null && oldData.isNotEmpty) {
      final filesList = _storageService.getStringList(_filesListKey);
      
      // Only migrate if new format is empty
      if (filesList.isEmpty) {
        try {
          final decoded = jsonDecode(oldData) as List<dynamic>;
          if (decoded.isNotEmpty) {
            // Create a default file name for migrated data
            const migratedFileName = 'Migrated_Data';
            
            // Save the data with the new file-based key
            await _storageService.saveString(_getFileStorageKey(migratedFileName), oldData);
            
            // Add to files list
            await _storageService.saveStringList(_filesListKey, [migratedFileName]);
            
            // Set as selected
            await _storageService.saveString(_selectedFileKey, migratedFileName);
            
            // Remove old key
            await _storageService.remove(oldKey);
          }
        } catch (_) {
          // If migration fails, just remove old key to prevent issues
          await _storageService.remove(oldKey);
        }
      } else {
        // New format exists, just remove old key
        await _storageService.remove(oldKey);
      }
    }
  }

  /// Load data for a specific file
  Future<void> _loadFileData(String fileName) async {
    final raw = _storageService.getString(_getFileStorageKey(fileName));
    if (raw == null || raw.isEmpty) {
      _prospects = [];
      _originalProspects = [];
      return;
    }
    
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      final loaded = decoded
          .whereType<Map<String, dynamic>>()
          .map(ProspectEntity.fromJson)
          .toList();
      _prospects = loaded;
      _originalProspects = List<ProspectEntity>.from(_prospects);
      _agencySortOrder = null;
      _citySortOrder = null;
      _zipSortOrder = null;
      _countySortOrder = null;
      _searchQuery = '';
      _currentPage = 1;
      _pageSize = 10;
    } catch (_) {
      // ignore invalid stored data
      _prospects = [];
      _originalProspects = [];
    }
  }

  /// Save the list of uploaded file names
  Future<void> _saveFilesList() async {
    await _storageService.saveStringList(_filesListKey, _uploadedFiles);
  }

  /// Set the selected file and load its data
  Future<void> setSelectedFile(String? fileName) async {
    if (fileName == null || !_uploadedFiles.contains(fileName)) {
      _selectedFileName = null;
      _prospects = [];
      _originalProspects = [];
      await _storageService.remove(_selectedFileKey);
      notifyListeners();
      return;
    }
    
    _selectedFileName = fileName;
    await _storageService.saveString(_selectedFileKey, fileName);
    await _loadFileData(fileName);
    _agencySortOrder = null;
    _citySortOrder = null;
    _zipSortOrder = null;
    _countySortOrder = null;
    _searchQuery = '';
    _currentPage = 1;
    _pageSize = 10;
    notifyListeners();
  }

  void setPageSize(dynamic value) {
    // Handle both int and String 'All'
    int newPageSize;
    if (value == 'All' || value == _allPageSize) {
      newPageSize = _allPageSize;
    } else if (value is int) {
      newPageSize = value;
    } else {
      return; // Invalid value
    }
    
    if (_pageSize == newPageSize) return;
    _pageSize = newPageSize;
    _currentPage = 1;
    notifyListeners();
  }

  void setPage(int page) {
    final clamped = page.clamp(1, totalPages);
    if (clamped == _currentPage) return;
    _currentPage = clamped;
    notifyListeners();
  }

  Future<void> pickAndParseProspects() async {
    setLoading(true);
    clearError();

    final result = await _pickAndParseUseCase.call();

    setLoading(false);

    if (result is repo.Right<dynamic, repo.ProspectFileData>) {
      // File was successfully selected and parsed
      final fileData = (result as repo.Right<dynamic, repo.ProspectFileData>).value;
      final fileName = fileData.fileName;
      final newProspects = fileData.prospects;
      
      // Check if file already exists
      if (_uploadedFiles.contains(fileName)) {
        // File already exists, replace its data
        _originalProspects = List<ProspectEntity>.from(newProspects);
      } else {
        // New file, add to list
        _uploadedFiles.add(fileName);
        await _saveFilesList();
        _originalProspects = List<ProspectEntity>.from(newProspects);
      }
      
      // Save the file's data
      final payload = _originalProspects.map((item) => item.toJson()).toList();
      await _storageService.saveString(_getFileStorageKey(fileName), jsonEncode(payload));
      
      // Select this file
      _selectedFileName = fileName;
      await _storageService.saveString(_selectedFileKey, fileName);
      
      _prospects = List<ProspectEntity>.from(_originalProspects);
      _agencySortOrder = null;
      _citySortOrder = null;
      _zipSortOrder = null;
      _countySortOrder = null;
      _searchQuery = '';
      _currentPage = 1;
      _pageSize = 10;
      notifyListeners();
      return;
    }
    if (result is repo.Left<dynamic, repo.ProspectFileData>) {
      final error = (result as repo.Left<dynamic, repo.ProspectFileData>).value;
      final errorMessage = error.message;
      
      // If user cancelled file selection, don't clear data or show error
      if (errorMessage == 'No file selected') {
        // User cancelled - do nothing, keep existing data
        return;
      }
      
      // Only show error if there was an actual file processing error
      setError(errorMessage);
      notifyListeners();
    }
  }

  void toggleAgencySort() {
    if (_originalProspects.isEmpty) return;
    // Cycle: null -> true (asc) -> false (desc) -> null
    if (_agencySortOrder == null) {
      _agencySortOrder = true; // ascending
      _citySortOrder = null; // Reset City sort when Agency is activated
      _zipSortOrder = null; // Reset Zip sort when Agency is activated
      _countySortOrder = null; // Reset County sort when Agency is activated
    } else if (_agencySortOrder == true) {
      _agencySortOrder = false; // descending
    } else {
      _agencySortOrder = null; // no sort
    }
    _applyAgencySorting();
    _currentPage = 1;
    notifyListeners();
  }

  void _applyAgencySorting() {
    if (_originalProspects.isEmpty) return;
    
    if (_agencySortOrder == null) {
      // No sort - restore original order
      _prospects = List<ProspectEntity>.from(_originalProspects);
    } else {
      // Sort from original data
      final sorted = List<ProspectEntity>.from(_originalProspects);
      sorted.sort((a, b) {
        final agencyA = a.agency.toLowerCase();
        final agencyB = b.agency.toLowerCase();
        final comparison = agencyA.compareTo(agencyB);
        return _agencySortOrder == true ? comparison : -comparison;
      });
      _prospects = sorted;
    }
  }

  void toggleCitySort() {
    if (_originalProspects.isEmpty) return;
    // Cycle: null -> true (asc) -> false (desc) -> null
    if (_citySortOrder == null) {
      _citySortOrder = true; // ascending
      _zipSortOrder = null; // Reset Zip sort when City is activated
      _agencySortOrder = null; // Reset Agency sort when City is activated
      _countySortOrder = null; // Reset County sort when City is activated
    } else if (_citySortOrder == true) {
      _citySortOrder = false; // descending
    } else {
      _citySortOrder = null; // no sort
    }
    _applySorting();
    _currentPage = 1;
    notifyListeners();
  }

  void toggleZipSort() {
    if (_originalProspects.isEmpty) return;
    // Cycle: null -> true (asc) -> false (desc) -> null
    if (_zipSortOrder == null) {
      _zipSortOrder = true; // ascending
      _citySortOrder = null; // Reset City sort when Zip is activated
      _agencySortOrder = null; // Reset Agency sort when Zip is activated
      _countySortOrder = null; // Reset County sort when Zip is activated
    } else if (_zipSortOrder == true) {
      _zipSortOrder = false; // descending
    } else {
      _zipSortOrder = null; // no sort
    }
    _applySorting();
    _currentPage = 1;
    notifyListeners();
  }

  void toggleCountySort() {
    if (_originalProspects.isEmpty) return;
    // Cycle: null -> true (asc) -> false (desc) -> null
    if (_countySortOrder == null) {
      _countySortOrder = true; // ascending
      _citySortOrder = null; // Reset City sort when County is activated
      _agencySortOrder = null; // Reset Agency sort when County is activated
      _zipSortOrder = null; // Reset Zip sort when County is activated
    } else if (_countySortOrder == true) {
      _countySortOrder = false; // descending
    } else {
      _countySortOrder = null; // no sort
    }
    _applySorting();
    _currentPage = 1;
    notifyListeners();
  }

  void _applySorting() {
    if (_originalProspects.isEmpty) return;
    
    List<ProspectEntity> sorted = List<ProspectEntity>.from(_originalProspects);
    
    // Apply City sort if active
    if (_citySortOrder != null) {
      sorted.sort((a, b) {
        final cityA = a.city.toLowerCase();
        final cityB = b.city.toLowerCase();
        final comparison = cityA.compareTo(cityB);
        return _citySortOrder == true ? comparison : -comparison;
      });
    }
    
    // Apply Zip sort if active (will override City sort if both are active)
    if (_zipSortOrder != null) {
      sorted.sort((a, b) {
        final zipA = a.zip.toLowerCase();
        final zipB = b.zip.toLowerCase();
        final comparison = zipA.compareTo(zipB);
        return _zipSortOrder == true ? comparison : -comparison;
      });
    }
    
    // Apply County sort if active
    if (_countySortOrder != null) {
      sorted.sort((a, b) {
        final countyA = a.county.toLowerCase();
        final countyB = b.county.toLowerCase();
        final comparison = countyA.compareTo(countyB);
        return _countySortOrder == true ? comparison : -comparison;
      });
    }
    
    _prospects = sorted;
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    _currentPage = 1;
    notifyListeners();
  }

  List<ProspectEntity> get _effectiveProspects {
    List<ProspectEntity> base;
    
    // Determine base list based on active sorts
    if (_agencySortOrder != null || _citySortOrder != null || _zipSortOrder != null || _countySortOrder != null) {
      base = _prospects;
    } else {
      base = _originalProspects;
    }
    
    if (_searchQuery.isEmpty) {
      return base;
    }
    
    final lowered = _searchQuery.toLowerCase();
    return base.where((prospect) {
      // Search across Agency, Address, City, County, State, Country, and Zip
      return prospect.agency.toLowerCase().contains(lowered) ||
          prospect.address.toLowerCase().contains(lowered) ||
          prospect.city.toLowerCase().contains(lowered) ||
          prospect.county.toLowerCase().contains(lowered) ||
          prospect.state.toLowerCase().contains(lowered) ||
          prospect.country.toLowerCase().contains(lowered) ||
          prospect.zip.toLowerCase().contains(lowered);
    }).toList();
  }
}
