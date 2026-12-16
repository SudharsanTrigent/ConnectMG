/// Entity for agent production drilldown data
class AgentProductionDrilldownEntity {
  final Map<String, dynamic> rawData;
  final List<AgentProductionDrilldownDataEntity>? data;

  AgentProductionDrilldownEntity({
    required this.rawData,
    this.data,
  });
}

/// Entity for individual drilldown data item
class AgentProductionDrilldownDataEntity {
  final String? prefix;
  final double? nbcMtd;
  final double? nbcYtd;
  final double? nbcItd;
  final double? wpMtd;
  final double? wpYtd;
  final double? wpItd;
  final double? rqcMtd;
  final double? rqcYtd;
  final double? rqcItd;
  final double? pifMtd;

  AgentProductionDrilldownDataEntity({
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
