import 'package:dash/domain/entities/agent_rep_entity.dart';


class AgentSearchEntity {
  final List<AgentRepEntity> agents;
  final Map<String, dynamic> rawData;

  AgentSearchEntity({
    required this.agents,
    required this.rawData,
  });
}
