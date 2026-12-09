import 'package:dash/data/models/agent_map_modal.dart';


class AgentSearchResponseModel {
  final List<AgentMapModel> agents;
  final Map<String, dynamic> rawData;

  AgentSearchResponseModel({
    required this.agents,
    required this.rawData,
  });

  factory AgentSearchResponseModel.fromJson(Map<String, dynamic> json) {
    final rawAgents = json['agents'];
    final List<AgentMapModel> agents;
    if (rawAgents is List) {
      agents = rawAgents
          .whereType<Map<String, dynamic>>()
          .map(AgentMapModel.fromJson)
          .toList();
    } else {
      agents = [];
    }

    return AgentSearchResponseModel(
      agents: agents,
      rawData: json,
    );
  }

  /// To JSON
  Map<String, dynamic> toJson() {
    final json = Map<String, dynamic>.from(rawData);
    json['agents'] = agents.map((agent) => agent.toJson()).toList();
    return json;
  }
}
