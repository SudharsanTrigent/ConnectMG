/// Contact model for agent access response
class ContactModel {
  final String? agentContactName;
  final String? agentContactTitle;
  final String? agentContactEmail;

  ContactModel({
    this.agentContactName,
    this.agentContactTitle,
    this.agentContactEmail,
  });

  factory ContactModel.fromJson(Map<String, dynamic> json) {
    return ContactModel(
      agentContactName: json['AGENT_CONTACT_NAME'] as String?,
      agentContactTitle: json['AGENT_CONTACT_TITLE'] as String?,
      agentContactEmail: json['AGENT_CONTACT_EMAIL'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'AGENT_CONTACT_NAME': agentContactName,
      'AGENT_CONTACT_TITLE': agentContactTitle,
      'AGENT_CONTACT_EMAIL': agentContactEmail,
    };
  }
}
