class RepStatsResponseModel {
  final Map<String, dynamic> rawData;
  final RepStatsDataModel? data;

  RepStatsResponseModel({
    required this.rawData,
    this.data,
  });

  factory RepStatsResponseModel.fromJson(Map<String, dynamic> json) {
    if (json.containsKey('success') &&
        json['success'] is List &&
        (json['success'] as List).isNotEmpty) {
      final repData = json['success'][0] as Map<String, dynamic>;
      return RepStatsResponseModel(
        rawData: json,
        data: RepStatsDataModel.fromJson(repData),
      );
    }
    return RepStatsResponseModel(rawData: json);
  }
}

class RepStatsDataModel {
  // Top Header KPIs
  final String? agencyCount;
  final String? officeCount;
  final double? wpYtd;

  // PIF (Policies In Force)
  final double? pifMtd;
  final double? pifMtdDeltaD;
  final double? pifYtd;
  final double? pifYtdDeltaD;
  final double? pifItd;
  final double? pifItdDeltaD;

  // New Business Count
  final double? nbcMtd;
  final double? nbcMtdDeltaD;
  final double? nbcYtd;
  final double? nbcYtdDeltaD;
  final double? nbcItd;
  final double? nbcItdDeltaD;

  // Loss Ratio (Incurred Loss / Earned Premium)
  final double? ilMtd;
  final double? epMtd;
  final double? ilYtd;
  final double? epYtd;
  final double? ilItd;
  final double? epItd;

  // Requotes (RQC)
  final double? rqcMtd;
  final double? rqcMtdDeltaD;
  final double? rqcYtd;
  final double? rqcYtdDeltaD;
  final double? rqcItd;
  final double? rqcItdDeltaD;

  // Written Premium
  final double? wpMtd;
  final double? wpMtdDeltaD;
  final double? wpYtdDeltaD;
  final double? wpItd;
  final double? wpItdDeltaD;

  RepStatsDataModel({
    this.agencyCount,
    this.officeCount,
    this.wpYtd,
    this.pifMtd,
    this.pifMtdDeltaD,
    this.pifYtd,
    this.pifYtdDeltaD,
    this.pifItd,
    this.pifItdDeltaD,
    this.nbcMtd,
    this.nbcMtdDeltaD,
    this.nbcYtd,
    this.nbcYtdDeltaD,
    this.nbcItd,
    this.nbcItdDeltaD,
    this.ilMtd,
    this.epMtd,
    this.ilYtd,
    this.epYtd,
    this.ilItd,
    this.epItd,
    this.rqcMtd,
    this.rqcMtdDeltaD,
    this.rqcYtd,
    this.rqcYtdDeltaD,
    this.rqcItd,
    this.rqcItdDeltaD,
    this.wpMtd,
    this.wpMtdDeltaD,
    this.wpYtdDeltaD,
    this.wpItd,
    this.wpItdDeltaD,
  });

  factory RepStatsDataModel.fromJson(Map<String, dynamic> json) {
    return RepStatsDataModel(
      agencyCount: json['AgencyCount']?.toString(),
      officeCount: json['OfficeCount']?.toString(),
      wpYtd: _parseDouble(json['WP_YTD']),
      pifMtd: _parseDouble(json['PIF_MTD']),
      pifMtdDeltaD: _parseDouble(json['PIF_MTD_DELTA_D']),
      pifYtd: _parseDouble(json['PIF_YTD']),
      pifYtdDeltaD: _parseDouble(json['PIF_YTD_DELTA_D']),
      pifItd: _parseDouble(json['PIF_ITD']),
      pifItdDeltaD: _parseDouble(json['PIF_ITD_DELTA_D']),
      nbcMtd: _parseDouble(json['NBC_MTD']),
      nbcMtdDeltaD: _parseDouble(json['NBC_MTD_DELTA_D']),
      nbcYtd: _parseDouble(json['NBC_YTD']),
      nbcYtdDeltaD: _parseDouble(json['NBC_YTD_DELTA_D']),
      nbcItd: _parseDouble(json['NBC_ITD']),
      nbcItdDeltaD: _parseDouble(json['NBC_ITD_DELTA_D']),
      ilMtd: _parseDouble(json['IL_MTD']),
      epMtd: _parseDouble(json['EP_MTD']),
      ilYtd: _parseDouble(json['IL_YTD']),
      epYtd: _parseDouble(json['EP_YTD']),
      ilItd: _parseDouble(json['IL_ITD']),
      epItd: _parseDouble(json['EP_ITD']),
      rqcMtd: _parseDouble(json['RQC_MTD']),
      rqcMtdDeltaD: _parseDouble(json['RQC_MTD_DELTA_D']),
      rqcYtd: _parseDouble(json['RQC_YTD']),
      rqcYtdDeltaD: _parseDouble(json['RQC_YTD_DELTA_D']),
      rqcItd: _parseDouble(json['RQC_ITD']),
      rqcItdDeltaD: _parseDouble(json['RQC_ITD_DELTA_D']),
      wpMtd: _parseDouble(json['WP_MTD']),
      wpMtdDeltaD: _parseDouble(json['WP_MTD_DELTA_D']),
      wpYtdDeltaD: _parseDouble(json['WP_YTD_DELTA_D']),
      wpItd: _parseDouble(json['WP_ITD']),
      wpItdDeltaD: _parseDouble(json['WP_ITD_DELTA_D']),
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
