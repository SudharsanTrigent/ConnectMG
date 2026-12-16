/// Model for agent production drilldown response (grouped by Prefix)
class AgentProductionDrilldownResponseModel {
  final Map<String, dynamic> rawData;
  final List<AgentProductionDrilldownDataModel>? data;

  AgentProductionDrilldownResponseModel({
    required this.rawData,
    this.data,
  });

  factory AgentProductionDrilldownResponseModel.fromJson(
      Map<String, dynamic> json) {
    if (json.containsKey('success') && json['success'] is List) {
      final drilldownDataList = (json['success'] as List)
          .map((item) => AgentProductionDrilldownDataModel.fromJson(
              item as Map<String, dynamic>))
          .toList();
      return AgentProductionDrilldownResponseModel(
        rawData: json,
        data: drilldownDataList,
      );
    }
    return AgentProductionDrilldownResponseModel(rawData: json);
  }
}

/// Model for individual drilldown data item (grouped by Prefix)
class AgentProductionDrilldownDataModel {
  final String? prefix; // Program name
  final double? nbcMtd; // New Business Count - MTD
  final double? nbcYtd; // New Business Count - YTD
  final double? nbcItd; // New Business Count - ITD
  final double? wpMtd; // Written Premium - MTD
  final double? wpYtd; // Written Premium - YTD
  final double? wpItd; // Written Premium - ITD
  final double? rqcMtd; // Requotes - MTD
  final double? rqcYtd; // Requotes - YTD
  final double? rqcItd; // Requotes - ITD
  final double? pifMtd; // Policy InForce - MTD

  AgentProductionDrilldownDataModel({
    this.prefix,
    this.nbcMtd,
    this.nbcYtd,
    this.nbcItd,
    this.wpMtd,
    this.wpYtd,
    this.wpItd,
    this.rqcMtd,
    this.rqcYtd,
    this.rqcItd,
    this.pifMtd,
  });

  factory AgentProductionDrilldownDataModel.fromJson(
      Map<String, dynamic> json) {
    return AgentProductionDrilldownDataModel(
      prefix: json['Prefix']?.toString(),
      nbcMtd: _parseDouble(json['NBC_MTD']),
      nbcYtd: _parseDouble(json['NBC_YTD']),
      nbcItd: _parseDouble(json['NBC_ITD']),
      wpMtd: _parseDouble(json['WP_MTD']),
      wpYtd: _parseDouble(json['WP_YTD']),
      wpItd: _parseDouble(json['WP_ITD']),
      rqcMtd: _parseDouble(json['RQC_MTD']),
      rqcYtd: _parseDouble(json['RQC_YTD']),
      rqcItd: _parseDouble(json['RQC_ITD']),
      pifMtd: _parseDouble(json['PIF_MTD']),
    );
  }

  static double? _parseDouble(dynamic value) {
    if (value == null) return null;
    if (value is double) return value;
    if (value is int) return value.toDouble();
    if (value is String) {
      return double.tryParse(value);
    }
    return null;
  }

  /// Get value for a specific data type and view level
  double? getValue(String dataType, String viewLevel) {
    final key = '${dataType}_$viewLevel';
    switch (key) {
      case 'NBC_MTD':
        return nbcMtd;
      case 'NBC_YTD':
        return nbcYtd;
      case 'NBC_ITD':
        return nbcItd;
      case 'WP_MTD':
        return wpMtd;
      case 'WP_YTD':
        return wpYtd;
      case 'WP_ITD':
        return wpItd;
      case 'RQC_MTD':
        return rqcMtd;
      case 'RQC_YTD':
        return rqcYtd;
      case 'RQC_ITD':
        return rqcItd;
      case 'PIF_MTD':
        return pifMtd;
      default:
        return null;
    }
  }
}
