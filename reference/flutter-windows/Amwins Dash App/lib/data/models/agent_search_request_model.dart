/// Agent search request model
class AgentSearchRequestModel {
  final double latitude;
  final double longitude;
  final int numAgents;
  final double radius;

  AgentSearchRequestModel({
    required this.latitude,
    required this.longitude,
    required this.numAgents,
    required this.radius,
  });

  /// To JSON
  Map<String, dynamic> toJson() {
    final locationString = '$latitude::$longitude';
    return {
      'location': locationString,
      'num_agents': numAgents,
      'radius': radius,
    };
  }
}

