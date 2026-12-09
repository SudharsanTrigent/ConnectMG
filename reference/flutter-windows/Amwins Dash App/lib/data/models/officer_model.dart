/// Officer model for agent access response
class OfficerModel {
  final String? agentOfcr;
  final String? agentLicNum;
  final String? agentLicExpDate;
  final String? agentLicNumType;

  OfficerModel({
    this.agentOfcr,
    this.agentLicNum,
    this.agentLicExpDate,
    this.agentLicNumType,
  });

  factory OfficerModel.fromJson(Map<String, dynamic> json) {
    return OfficerModel(
      agentOfcr: json['AGENT_OFCR'] as String?,
      agentLicNum: json['AGENT_LIC_NUM'] as String?,
      agentLicExpDate: json['AGENT_LIC_EXP_DATE'] as String?,
      agentLicNumType: json['AGENT_LIC_NUM_TYPE'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'AGENT_OFCR': agentOfcr,
      'AGENT_LIC_NUM': agentLicNum,
      'AGENT_LIC_EXP_DATE': agentLicExpDate,
      'AGENT_LIC_NUM_TYPE': agentLicNumType,
    };
  }
}
