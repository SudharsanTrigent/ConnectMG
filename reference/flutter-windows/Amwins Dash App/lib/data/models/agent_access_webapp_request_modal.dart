/// Agent access request model for webapp API
class AgentAccessWebappRequestModal {
  final String action;
  final String agentNumber;

  AgentAccessWebappRequestModal({
    required this.action,
    required this.agentNumber,
  });

  /// To JSON
  Map<String, dynamic> toJson() {
    return {
      'action': action,
      'agent_number': agentNumber,
    };
  }
}
