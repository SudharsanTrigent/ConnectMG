import 'package:dash/domain/entities/agent_rep_entity.dart';

class AgentAccessEntity {
  final AgentRepEntity? agent;
  final Map<String, dynamic> rawData;

  AgentAccessEntity({
    required this.agent,
    required this.rawData,
  });
}
