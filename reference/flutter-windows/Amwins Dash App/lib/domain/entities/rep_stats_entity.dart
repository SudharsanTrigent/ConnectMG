class RepStatsEntity {
  final Map<String, dynamic> rawData;
  final RepStatsDataEntity? data;

  RepStatsEntity({
    required this.rawData,
    this.data,
  });
}

class RepStatsDataEntity {
  final String? agencyCount;
  final String? officeCount;
  final double? wpYtd;

  final double? pifMtd;
  final double? pifMtdDeltaD;
  final double? pifYtd;
  final double? pifYtdDeltaD;
  final double? pifItd;
  final double? pifItdDeltaD;

  final double? nbcMtd;
  final double? nbcMtdDeltaD;
  final double? nbcYtd;
  final double? nbcYtdDeltaD;
  final double? nbcItd;
  final double? nbcItdDeltaD;

  final double? ilMtd;
  final double? epMtd;
  final double? ilYtd;
  final double? epYtd;
  final double? ilItd;
  final double? epItd;

  final double? rqcMtd;
  final double? rqcMtdDeltaD;
  final double? rqcYtd;
  final double? rqcYtdDeltaD;
  final double? rqcItd;
  final double? rqcItdDeltaD;

  final double? wpMtd;
  final double? wpMtdDeltaD;
  final double? wpYtdDeltaD;
  final double? wpItd;
  final double? wpItdDeltaD;

  RepStatsDataEntity({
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
}
