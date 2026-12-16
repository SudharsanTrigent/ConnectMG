class AgentProductionEntity {
  final Map<String, dynamic> rawData;
  final List<AgentProductionDataEntity>? data;

  AgentProductionEntity({
    required this.rawData,
    this.data,
  });
}

class AgentProductionDataEntity {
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

  AgentProductionDataEntity({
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
}
