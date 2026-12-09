import 'package:dash/data/models/agent_map_modal.dart';

/// Agent search response model
class AgentMapSearchResponseModel {
  final List<AgentMapModel> agents;

  AgentMapSearchResponseModel({required this.agents});

  /// From JSON
  factory AgentMapSearchResponseModel.fromJson(Map<String, dynamic> json) {
    final agentsList = json['agents'] as List<dynamic>? ?? [];
    final agents = agentsList
        .map((agentJson) => AgentMapModel.fromJson(agentJson as Map<String, dynamic>))
        .toList();
    return AgentMapSearchResponseModel(agents: agents);
  }

  /// To JSON
  Map<String, dynamic> toJson() {
    return {
      'agents': agents.map((agent) => agent.toJson()).toList(),
    };
  }
}
