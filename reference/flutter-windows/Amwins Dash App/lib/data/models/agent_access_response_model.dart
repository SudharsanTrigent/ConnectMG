import 'agent_model.dart';

class AgentAccessResponseModel {
  final AgentModel? agent;
  final Map<String, dynamic> rawData;

  AgentAccessResponseModel({
    required this.agent,
    required this.rawData,
  });

  factory AgentAccessResponseModel.fromJson(Map<String, dynamic> json) {
    // API may return the agent data at root level
    return AgentAccessResponseModel(
      agent: AgentModel.fromJson(json),
      rawData: json,
    );
  }
}
