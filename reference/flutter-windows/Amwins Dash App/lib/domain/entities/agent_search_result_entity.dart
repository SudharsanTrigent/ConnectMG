import 'agent_entity.dart';

/// Agent search result entity
class AgentSearchResultEntity {
  final List<AgentEntity> agents;

  AgentSearchResultEntity({required this.agents});

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;

    return other is AgentSearchResultEntity &&
        other.agents.length == agents.length &&
        other.agents.every((agent) => agents.contains(agent));
  }

  @override
  int get hashCode => agents.hashCode;
}

