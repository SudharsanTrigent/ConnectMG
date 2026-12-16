/// User entity
class UserEntity {
  final String? fullName;
  final String email;
  final String? currentCheckedInAgent;
  final String? currentCheckedInVisitId;
  final String? lastCheckedOutAgent;
  final Map<String, dynamic>? securityTags;

  UserEntity({
    this.fullName,
    required this.email,
    this.currentCheckedInAgent,
    this.currentCheckedInVisitId,
    this.lastCheckedOutAgent,
    this.securityTags,
  });

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;

    return other is UserEntity &&
        other.fullName == fullName &&
        other.email == email &&
        other.currentCheckedInAgent == currentCheckedInAgent &&
        other.currentCheckedInVisitId == currentCheckedInVisitId &&
        other.lastCheckedOutAgent == lastCheckedOutAgent;
  }

  @override
  int get hashCode {
    return fullName.hashCode ^
        email.hashCode ^
        currentCheckedInAgent.hashCode ^
        currentCheckedInVisitId.hashCode ^
        lastCheckedOutAgent.hashCode;
  }
}
