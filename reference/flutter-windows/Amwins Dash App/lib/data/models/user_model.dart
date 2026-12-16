/// User model for API responses
class UserModel {
  final String? fullName;
  final String email;
  final String? currentCheckedInAgent;
  final String? currentCheckedInVisitId;
  final String? lastCheckedOutAgent;
  final Map<String, dynamic>? securityTags;

  UserModel({
    this.fullName,
    required this.email,
    this.currentCheckedInAgent,
    this.currentCheckedInVisitId,
    this.lastCheckedOutAgent,
    this.securityTags,
  });

  /// From JSON
  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      fullName: json['full_name'] as String?,
      email: json['email'] as String,
      currentCheckedInAgent: json['current_checked_in_agent'] as String?,
      currentCheckedInVisitId: json['current_checked_in_visit_id'] as String?,
      lastCheckedOutAgent: json['last_checked_out_agent'] as String?,
      securityTags: json['security_tags'] as Map<String, dynamic>?,
    );
  }

  /// To JSON
  Map<String, dynamic> toJson() {
    return {
      'full_name': fullName,
      'email': email,
      'current_checked_in_agent': currentCheckedInAgent,
      'current_checked_in_visit_id': currentCheckedInVisitId,
      'last_checked_out_agent': lastCheckedOutAgent,
      'security_tags': securityTags,
    };
  }
}
