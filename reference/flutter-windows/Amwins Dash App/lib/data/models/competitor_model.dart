/// Competitor model for agent access response
class CompetitorModel {
  final String? competitorCompanyName;
  final String? competitorState;
  final String? competitorId;
  final String? isAgentAssigned;

  CompetitorModel({
    this.competitorCompanyName,
    this.competitorState,
    this.competitorId,
    this.isAgentAssigned,
  });

  factory CompetitorModel.fromJson(Map<String, dynamic> json) {
    return CompetitorModel(
      competitorCompanyName: json['COMPETITOR_COMPANY_NAME'] as String?,
      competitorState: json['COMPETITOR_STATE'] as String?,
      competitorId: json['COMPETITOR_ID'] as String?,
      isAgentAssigned: json['IS_AGENT_ASSIGNED'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'COMPETITOR_COMPANY_NAME': competitorCompanyName,
      'COMPETITOR_STATE': competitorState,
      'COMPETITOR_ID': competitorId,
      'IS_AGENT_ASSIGNED': isAgentAssigned,
    };
  }
}
