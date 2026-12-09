import 'dart:convert';
import 'dart:io';

import 'package:csv/csv.dart';
import 'package:excel/excel.dart';
import 'package:file_picker/file_picker.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/prospect_entity.dart';
import '../../domain/repositories/prospect_upload_repository.dart';

/// Helper class for header validation result
class _HeaderValidationResult {
  final bool isValid;
  final String? errorMessage;
  final Map<String, int>? columnIndices;
  
  _HeaderValidationResult({
    required this.isValid,
    this.errorMessage,
    this.columnIndices,
  });
}

/// Data class to hold file name and prospects
class ProspectFileData {
  final String fileName;
  final List<ProspectEntity> prospects;

  ProspectFileData({
    required this.fileName,
    required this.prospects,
  });
}

class ProspectUploadRepositoryImpl implements ProspectUploadRepository {
  @override
  Future<Either<Failure, ProspectFileData>> pickAndParseProspects() async {
    try {
      final result = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: const ['xlsx', 'csv'],
        withData: true,
      );
      if (result == null || result.files.isEmpty) {
        return Left(ServerFailure('No file selected'));
      }

      final file = result.files.single;
      final fileName = file.name ?? 'unknown_file';
      final extension = (file.extension ?? '').toLowerCase();
      final bytes = file.bytes ??
          (file.path != null ? await File(file.path!).readAsBytes() : null);

      if (bytes == null || bytes.isEmpty) {
        return Left(ServerFailure('Unable to read file'));
      }

      if (extension == 'xlsx') {
        try {
          final prospects = _parseExcel(bytes);
          return Right(ProspectFileData(fileName: fileName, prospects: prospects));
        } on FormatException catch (e) {
          return Left(ServerFailure(e.message));
        } catch (e) {
          return Left(ServerFailure('Failed to parse Excel file: $e'));
        }
      }

      if (extension == 'csv') {
        try {
          final prospects = _parseCsv(bytes);
          return Right(ProspectFileData(fileName: fileName, prospects: prospects));
        } on FormatException catch (e) {
          return Left(ServerFailure(e.message));
        } catch (e) {
          return Left(ServerFailure('Failed to parse CSV file: $e'));
        }
      }

      return Left(ServerFailure('Unsupported file type'));
    } catch (e) {
      return Left(ServerFailure('Failed to parse file: $e'));
    }
  }

  List<ProspectEntity> _parseCsv(List<int> bytes) {
    final content = utf8.decode(bytes);
    final rows = const CsvToListConverter().convert(content);
    return _rowsToProspects(rows);
  }

  List<ProspectEntity> _parseExcel(List<int> bytes) {
    final excel = Excel.decodeBytes(bytes);
    if (excel.tables.isEmpty) return [];
    final sheetName = excel.tables.keys.first;
    final sheet = excel.tables[sheetName];
    final rows = sheet?.rows ?? [];
    final mappedRows = rows
        .map((row) => row.map((cell) => cell?.value).toList())
        .toList();
    return _rowsToProspects(mappedRows);
  }

  List<ProspectEntity> _rowsToProspects(List<List<dynamic>> rows) {
    if (rows.isEmpty) return [];
    
    // Check if first row is a header
    final hasHeader = _looksLikeHeader(rows.first);
    if (!hasHeader) {
      throw FormatException('An unsupported Excel file has been attached. Please verify and ensure that the columns match the required format.');
    }
    
    // Validate required columns in header
    final headerRow = rows.first;
    final headerValidation = _validateRequiredColumns(headerRow);
    if (!headerValidation.isValid) {
      throw FormatException(headerValidation.errorMessage ?? 'Invalid Excel: Missing required columns');
    }
    
    // Get column indices from header
    final columnIndices = headerValidation.columnIndices!;
    
    // Start parsing from row 1 (skip header)
    final prospects = <ProspectEntity>[];
    for (var i = 1; i < rows.length; i++) {
      final row = rows[i];
      if (row.isEmpty) continue;
      final values = row.map((value) => value?.toString() ?? '').toList();
      final hasContent = values.any((value) => value.trim().isNotEmpty);
      if (!hasContent) continue;
      
      prospects.add(
        ProspectEntity(
          agency: _valueAt(values, columnIndices['agency'] ?? -1),
          contact: _valueAt(values, columnIndices['contact'] ?? -1),
          rank: _valueAt(values, columnIndices['rank'] ?? -1),
          address: _valueAt(values, columnIndices['address'] ?? -1),
          city: _valueAt(values, columnIndices['city'] ?? -1),
          state: _valueAt(values, columnIndices['state'] ?? -1),
          county: _valueAt(values, columnIndices['county'] ?? -1),
          zip: _valueAt(values, columnIndices['zip'] ?? -1),
          country: _valueAt(values, columnIndices['country'] ?? -1),
          phone: _valueAt(values, columnIndices['phone'] ?? -1),
          email: _valueAt(values, columnIndices['email'] ?? -1),
          note: _valueAt(values, columnIndices['note'] ?? -1),
        ),
      );
    }
    print('Prospects: parsed rows with data: ${prospects.length}');
    return prospects;
  }
  
  /// Validates that the header row contains all required columns
  /// Required columns: Agency, Address, City, State, County
  _HeaderValidationResult _validateRequiredColumns(List<dynamic> headerRow) {
    // Normalize header values (lowercase, trim)
    final normalizedHeaders = headerRow
        .map((value) => value?.toString().toLowerCase().trim() ?? '')
        .toList();
    
    // Required columns (case-insensitive)
    final requiredColumns = ['agency', 'address', 'city', 'state', 'county'];
    
    // Find column indices
    final columnIndices = <String, int>{};
    final missingColumns = <String>[];
    
    // Check each required column
    for (final requiredCol in requiredColumns) {
      int? foundIndex;
      
      // Try exact match first
      for (int i = 0; i < normalizedHeaders.length; i++) {
        if (normalizedHeaders[i] == requiredCol) {
          foundIndex = i;
          break;
        }
      }
      
      // If not found, try partial match (e.g., "Agency Name" matches "Agency")
      if (foundIndex == null) {
        for (int i = 0; i < normalizedHeaders.length; i++) {
          if (normalizedHeaders[i].contains(requiredCol) || 
              requiredCol.contains(normalizedHeaders[i])) {
            foundIndex = i;
            break;
          }
        }
      }
      
      if (foundIndex != null) {
        columnIndices[requiredCol] = foundIndex;
      } else {
        missingColumns.add(requiredCol);
      }
    }
    
    // Also find optional columns for mapping
    final optionalColumns = {
      'contact': ['contact', 'contact name', 'contact person'],
      'rank': ['rank', 'ranking', 'priority'],
      'zip': ['zip', 'zip code', 'postal code', 'postcode'],
      'country': ['country'],
      'phone': ['phone', 'phone number', 'telephone'],
      'email': ['email', 'e-mail', 'email address'],
      'note': ['note', 'notes', 'comment', 'comments'],
    };
    
    for (final entry in optionalColumns.entries) {
      final key = entry.key;
      final possibleNames = entry.value;
      
      for (int i = 0; i < normalizedHeaders.length; i++) {
        final header = normalizedHeaders[i];
        if (possibleNames.any((name) => header == name || header.contains(name))) {
          columnIndices[key] = i;
          break;
        }
      }
    }
    
    // Check if all required columns are present
    if (missingColumns.isNotEmpty) {
      final missingList = missingColumns.map((c) => c.toUpperCase()).join(', ');
      return _HeaderValidationResult(
        isValid: false,
        errorMessage: 'Invalid Excel: Missing required columns: $missingList. Required columns are: Agency, Address, City, State, County',
        columnIndices: null,
      );
    }
    
    return _HeaderValidationResult(
      isValid: true,
      errorMessage: null,
      columnIndices: columnIndices,
    );
  }

  String _valueAt(List<String> values, int index) {
    if (index < 0 || index >= values.length) return '';
    return values[index];
  }

  bool _looksLikeHeader(List<dynamic> row) {
    final normalized = row
        .map((value) => value?.toString().toLowerCase().trim() ?? '')
        .toList();
    return normalized.any((value) =>
        value.contains('agency') ||
        value.contains('contact') ||
        value.contains('address') ||
        value.contains('phone') ||
        value.contains('email'));
  }
}

abstract class Either<L, R> {
  const Either();
}

class Left<L, R> extends Either<L, R> {
  final L value;
  const Left(this.value);
}

class Right<L, R> extends Either<L, R> {
  final R value;
  const Right(this.value);
}
