/// Agent entity
class AgentEntity {
  final double? distance;
  final String agentNumber;
  final String? agentCurrentStatus;
  final String? agentStatus;
  final String? agentSuspCode;
  final String? agentSuspDate;
  final String agentName1;
  final String? agentName2;
  final String? agentAddress1;
  final String? agentAddress2;
  final String? agentCity;
  final String? agentState;
  final String? agentZip1;
  final String? agentZip2;
  final String? lat;
  final String? long;
  final String? agentLocationLastUpdate;
  final String? agentPhoneNumber;
  final String? agentFax;
  final String? agentCheckinEnabled;
  final String? mktRepFullName;
  final String? mktRepUsername;
  final String? mktRepEmail;

  AgentEntity({
    this.distance,
    required this.agentNumber,
    this.agentCurrentStatus,
    this.agentStatus,
    this.agentSuspCode,
    this.agentSuspDate,
    required this.agentName1,
    this.agentName2,
    this.agentAddress1,
    this.agentAddress2,
    this.agentCity,
    this.agentState,
    this.agentZip1,
    this.agentZip2,
    this.lat,
    this.long,
    this.agentLocationLastUpdate,
    this.agentPhoneNumber,
    this.agentFax,
    this.agentCheckinEnabled,
    this.mktRepFullName,
    this.mktRepUsername,
    this.mktRepEmail,
  });

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;

    return other is AgentEntity &&
        other.agentNumber == agentNumber &&
        other.agentName1 == agentName1;
  }

  @override
  int get hashCode => agentNumber.hashCode ^ agentName1.hashCode;
}


