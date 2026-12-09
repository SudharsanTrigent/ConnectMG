class AgentProductionResponseModel {
  final Map<String, dynamic> rawData;
  final List<AgentProductionDataModel>? data;

  AgentProductionResponseModel({
    required this.rawData,
    this.data,
  });

  factory AgentProductionResponseModel.fromJson(Map<String, dynamic> json) {
    if (json.containsKey('success') &&
        json['success'] is List) {
      final agentDataList = (json['success'] as List)
          .map((item) => AgentProductionDataModel.fromJson(item as Map<String, dynamic>))
          .toList();
      return AgentProductionResponseModel(
        rawData: json,
        data: agentDataList,
      );
    }
    return AgentProductionResponseModel(rawData: json);
  }
}

class AgentProductionDataModel {
  // Month To Date (MTD)
  final double? wpMtd;
  final double? pifMtd;
  final double? nbcMtd;
  final double? rqcMtd;
  final double? ilMtd;
  final double? epMtd;
  final double? wpMtdDeltaD;
  final double? pifMtdDeltaD;
  final double? nbcMtdDeltaD;
  final double? rqcMtdDeltaD;

  // Year To Date (YTD)
  final double? wpYtd;
  final double? nbcYtd;
  final double? rqcYtd;
  final double? ilYtd;
  final double? epYtd;
  final double? wpYtdDeltaD;
  final double? nbcYtdDeltaD;
  final double? rqcYtdDeltaD;

  // Inception To Date (ITD)
  final double? wpItd;
  final double? nbcItd;
  final double? rqcItd;
  final double? ilItd;
  final double? epItd;
  final double? wpItdDeltaD;
  final double? nbcItdDeltaD;
  final double? rqcItdDeltaD;

  AgentProductionDataModel({
    this.wpMtd,
    this.pifMtd,
    this.nbcMtd,
    this.rqcMtd,
    this.ilMtd,
    this.epMtd,
    this.wpMtdDeltaD,
    this.pifMtdDeltaD,
    this.nbcMtdDeltaD,
    this.rqcMtdDeltaD,
    this.wpYtd,
    this.nbcYtd,
    this.rqcYtd,
    this.ilYtd,
    this.epYtd,
    this.wpYtdDeltaD,
    this.nbcYtdDeltaD,
    this.rqcYtdDeltaD,
    this.wpItd,
    this.nbcItd,
    this.rqcItd,
    this.ilItd,
    this.epItd,
    this.wpItdDeltaD,
    this.nbcItdDeltaD,
    this.rqcItdDeltaD,
  });

  factory AgentProductionDataModel.fromJson(Map<String, dynamic> json) {
    return AgentProductionDataModel(
      wpMtd: _parseDouble(json['WP_MTD']),
      pifMtd: _parseDouble(json['PIF_MTD']),
      nbcMtd: _parseDouble(json['NBC_MTD']),
      rqcMtd: _parseDouble(json['RQC_MTD']),
      ilMtd: _parseDouble(json['IL_MTD']),
      epMtd: _parseDouble(json['EP_MTD']),
      wpMtdDeltaD: _parseDouble(json['WP_MTD_DELTA_D']),
      pifMtdDeltaD: _parseDouble(json['PIF_MTD_DELTA_D']),
      nbcMtdDeltaD: _parseDouble(json['NBC_MTD_DELTA_D']),
      rqcMtdDeltaD: _parseDouble(json['RQC_MTD_DELTA_D']),
      wpYtd: _parseDouble(json['WP_YTD']),
      nbcYtd: _parseDouble(json['NBC_YTD']),
      rqcYtd: _parseDouble(json['RQC_YTD']),
      ilYtd: _parseDouble(json['IL_YTD']),
      epYtd: _parseDouble(json['EP_YTD']),
      wpYtdDeltaD: _parseDouble(json['WP_YTD_DELTA_D']),
      nbcYtdDeltaD: _parseDouble(json['NBC_YTD_DELTA_D']),
      rqcYtdDeltaD: _parseDouble(json['RQC_YTD_DELTA_D']),
      wpItd: _parseDouble(json['WP_ITD']),
      nbcItd: _parseDouble(json['NBC_ITD']),
      rqcItd: _parseDouble(json['RQC_ITD']),
      ilItd: _parseDouble(json['IL_ITD']),
      epItd: _parseDouble(json['EP_ITD']),
      wpItdDeltaD: _parseDouble(json['WP_ITD_DELTA_D']),
      nbcItdDeltaD: _parseDouble(json['NBC_ITD_DELTA_D']),
      rqcItdDeltaD: _parseDouble(json['RQC_ITD_DELTA_D']),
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
}
