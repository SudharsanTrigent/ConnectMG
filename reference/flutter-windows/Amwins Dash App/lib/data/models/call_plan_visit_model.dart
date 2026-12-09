class CallPlanVisitModel {
  final String agentName;
  final String agentNumber;

  CallPlanVisitModel({
    required this.agentName,
    required this.agentNumber,
  });

  factory CallPlanVisitModel.fromJson(Map<String, dynamic> json) {
    final agentName =
        json['AgentName']?.toString() ?? json['agent_name']?.toString() ?? '';
    final agentNumber = json['AgentNumber']?.toString() ??
        json['agent_number']?.toString() ??
        '';

    return CallPlanVisitModel(
      agentName: agentName,
      agentNumber: agentNumber,
    );
  }
}
