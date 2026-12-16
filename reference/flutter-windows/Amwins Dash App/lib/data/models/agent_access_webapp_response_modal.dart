import 'officer_model.dart';
import 'contact_model.dart';
import 'agent_note_model.dart';
import 'competitor_model.dart';

/// Comprehensive agent access response model for webapp API
class AgentAccessWebappResponseModal {
  // Basic Agent Information
  final String? agentNumber;
  final String? agentAgencyCode;
  final String? agentMasterGroupCode;
  final String? agentName1;
  
  // Mailing Address
  final String? agentMailAddr;
  final String? agentMailCity;
  final String? agentMailSt;
  final String? agentMailZip1;
  final String? agentMailZip2;
  
  // Phone Information
  final String? agentPhArea;
  final String? agentPhNbr1;
  final String? agentPhNbr2;
  
  // Fax Information
  final String? agentFaxArea;
  final String? agentFaxNbr1;
  final String? agentFaxNbr2;
  
  // Status Information
  final String? agentCurrentStatus;
  final String? agentStatus;
  final String? agentSuspCode;
  final String? agentSuspReason;
  final String? agentSuspDate;
  
  // Tax Information
  final String? agent1099Type;
  final String? agentTaxName;
  
  // Physical Address
  final String? agentPhyAddr1;
  final String? agentPhyAddr2;
  final String? agentPhyCity;
  final String? agentPhySt;
  final String? agentPhyZip1;
  final String? agentPhyZip2;
  final String? agentPhyCounty;
  final String? agentPhyLatitude;
  final String? agentPhyLongitude;
  final String? agentLatLongStatus;
  
  // Marketing Representative
  final String? agentMktRep;
  final String? marketingRep;
  final String? marketingRepFullName;
  final String? marketingRepEmail;
  
  // E&O Information
  final String? agentEAndO;
  final String? agentEAndOLim;
  
  // Contact Information
  final String? agentEmailAddr;
  
  // Business Information
  final String? agentComparativeRater;
  final String? agentNotifyMethod;
  final String? agentPremVolume;
  final String? agentMktgGrade;
  final String? agentUwGrade;
  final String? agentContractDate;
  final String? agentContractVersionNum;
  
  // Operating Hours
  final String? agentSunOpenTime;
  final String? agentSunCloseTime;
  final String? agentMonOpenTime;
  final String? agentMonCloseTime;
  final String? agentTuesOpenTime;
  final String? agentTuesCloseTime;
  final String? agentWedOpenTime;
  final String? agentWedCloseTime;
  final String? agentThurOpenTime;
  final String? agentThurCloseTime;
  final String? agentFriOpenTime;
  final String? agentFriCloseTime;
  final String? agentSatOpenTime;
  final String? agentSatCloseTime;
  final String? agentCheckinEnabled;
  
  // Additional Fields
  final String? agentId;
  final String? callplanTotalCheckins;
  final String? callplanTotalCheckinsByCurrentRep;
  final String? callplanLastVisitDate;
  final String? callplanLastVisitByRepDate;
  final String? officeCount;
  final String? masterCount;
  
  // Nested Arrays
  final List<OfficerModel> officers;
  final List<ContactModel> contacts;
  final List<AgentNoteModel> agentNotes;
  final List<dynamic> agentMarketingAdviceNotes;
  final List<CompetitorModel> agentCompetitors;
  final List<dynamic> recentPolicies;
  
  // Raw data for any additional fields
  final Map<String, dynamic> rawData;

  AgentAccessWebappResponseModal({
    this.agentNumber,
    this.agentAgencyCode,
    this.agentMasterGroupCode,
    this.agentName1,
    this.agentMailAddr,
    this.agentMailCity,
    this.agentMailSt,
    this.agentMailZip1,
    this.agentMailZip2,
    this.agentPhArea,
    this.agentPhNbr1,
    this.agentPhNbr2,
    this.agentFaxArea,
    this.agentFaxNbr1,
    this.agentFaxNbr2,
    this.agentCurrentStatus,
    this.agentStatus,
    this.agentSuspCode,
    this.agentSuspReason,
    this.agentSuspDate,
    this.agent1099Type,
    this.agentTaxName,
    this.agentPhyAddr1,
    this.agentPhyAddr2,
    this.agentPhyCity,
    this.agentPhySt,
    this.agentPhyZip1,
    this.agentPhyZip2,
    this.agentPhyCounty,
    this.agentPhyLatitude,
    this.agentPhyLongitude,
    this.agentLatLongStatus,
    this.agentMktRep,
    this.marketingRep,
    this.marketingRepFullName,
    this.marketingRepEmail,
    this.agentEAndO,
    this.agentEAndOLim,
    this.agentEmailAddr,
    this.agentComparativeRater,
    this.agentNotifyMethod,
    this.agentPremVolume,
    this.agentMktgGrade,
    this.agentUwGrade,
    this.agentContractDate,
    this.agentContractVersionNum,
    this.agentSunOpenTime,
    this.agentSunCloseTime,
    this.agentMonOpenTime,
    this.agentMonCloseTime,
    this.agentTuesOpenTime,
    this.agentTuesCloseTime,
    this.agentWedOpenTime,
    this.agentWedCloseTime,
    this.agentThurOpenTime,
    this.agentThurCloseTime,
    this.agentFriOpenTime,
    this.agentFriCloseTime,
    this.agentSatOpenTime,
    this.agentSatCloseTime,
    this.agentCheckinEnabled,
    this.agentId,
    this.callplanTotalCheckins,
    this.callplanTotalCheckinsByCurrentRep,
    this.callplanLastVisitDate,
    this.callplanLastVisitByRepDate,
    this.officeCount,
    this.masterCount,
    required this.officers,
    required this.contacts,
    required this.agentNotes,
    required this.agentMarketingAdviceNotes,
    required this.agentCompetitors,
    required this.recentPolicies,
    required this.rawData,
  });

  factory AgentAccessWebappResponseModal.fromJson(Map<String, dynamic> json) {
    // Parse Officers
    final List<OfficerModel> officers = [];
    if (json['Officers'] is List) {
      officers.addAll(
        (json['Officers'] as List)
            .whereType<Map<String, dynamic>>()
            .map((item) => OfficerModel.fromJson(item))
            .toList(),
      );
    }

    // Parse Contacts
    final List<ContactModel> contacts = [];
    if (json['Contacts'] is List) {
      contacts.addAll(
        (json['Contacts'] as List)
            .whereType<Map<String, dynamic>>()
            .map((item) => ContactModel.fromJson(item))
            .toList(),
      );
    }

    // Parse AGENT_NOTES
    final List<AgentNoteModel> agentNotes = [];
    if (json['AGENT_NOTES'] is List) {
      agentNotes.addAll(
        (json['AGENT_NOTES'] as List)
            .whereType<Map<String, dynamic>>()
            .map((item) => AgentNoteModel.fromJson(item))
            .toList(),
      );
    }

    // Parse AGENT_MARKETING_ADVICE_NOTES
    final List<dynamic> agentMarketingAdviceNotes = [];
    if (json['AGENT_MARKETING_ADVICE_NOTES'] is List) {
      agentMarketingAdviceNotes.addAll(json['AGENT_MARKETING_ADVICE_NOTES'] as List);
    }

    // Parse AGENT_COMPETITORS
    final List<CompetitorModel> agentCompetitors = [];
    if (json['AGENT_COMPETITORS'] is List) {
      agentCompetitors.addAll(
        (json['AGENT_COMPETITORS'] as List)
            .whereType<Map<String, dynamic>>()
            .map((item) => CompetitorModel.fromJson(item))
            .toList(),
      );
    }

    // Parse RECENT_POLICIES
    final List<dynamic> recentPolicies = [];
    if (json['RECENT_POLICIES'] is List) {
      recentPolicies.addAll(json['RECENT_POLICIES'] as List);
    }

    return AgentAccessWebappResponseModal(
      agentNumber: json['AGENT_NUMBER']?.toString(),
      agentAgencyCode: json['AGENT_AGENCY_CODE'] as String?,
      agentMasterGroupCode: json['AGENT_MASTER_GROUP_CODE'] as String?,
      agentName1: json['AGENT_NAME1'] as String?,
      agentMailAddr: json['AGENT_MAIL_ADDR'] as String?,
      agentMailCity: json['AGENT_MAIL_CITY'] as String?,
      agentMailSt: json['AGENT_MAIL_ST'] as String?,
      agentMailZip1: json['AGENT_MAIL_ZIP1'] as String?,
      agentMailZip2: json['AGENT_MAIL_ZIP2'] as String?,
      agentPhArea: json['AGENT_PH_AREA'] as String?,
      agentPhNbr1: json['AGENT_PH_NBR1'] as String?,
      agentPhNbr2: json['AGENT_PH_NBR2'] as String?,
      agentFaxArea: json['AGENT_FAX_AREA'] as String?,
      agentFaxNbr1: json['AGENT_FAX_NBR1'] as String?,
      agentFaxNbr2: json['AGENT_FAX_NBR2'] as String?,
      agentCurrentStatus: json['agent_current_status'] as String?,
      agentStatus: json['AGENT_STATUS'] as String?,
      agentSuspCode: json['AGENT_SUSP_CODE'] as String?,
      agentSuspReason: json['AGENT_SUSP_REASON'] as String?,
      agentSuspDate: json['AGENT_SUSP_DATE'] as String?,
      agent1099Type: json['AGENT_1099_TYPE'] as String?,
      agentTaxName: json['AGENT_TAX_NAME'] as String?,
      agentPhyAddr1: json['AGENT_PHY_ADDR1'] as String?,
      agentPhyAddr2: json['AGENT_PHY_ADDR2'] as String?,
      agentPhyCity: json['AGENT_PHY_CITY'] as String?,
      agentPhySt: json['AGENT_PHY_ST'] as String?,
      agentPhyZip1: json['AGENT_PHY_ZIP1'] as String?,
      agentPhyZip2: json['AGENT_PHY_ZIP2'] as String?,
      agentPhyCounty: json['AGENT_PHY_COUNTY'] as String?,
      agentPhyLatitude: json['AGENT_PHY_LATITUDE'] as String?,
      agentPhyLongitude: json['AGENT_PHY_LONGITUDE'] as String?,
      agentLatLongStatus: json['AGENT_LAT_LONG_STATUS'] as String?,
      agentMktRep: json['AGENT_MKT_REP'] as String?,
      marketingRep: json['marketing_rep'] as String?,
      marketingRepFullName: json['marketing_rep_full_name'] as String?,
      marketingRepEmail: json['marketing_rep_email'] as String?,
      agentEAndO: json['AGENT_E_AND_O'] as String?,
      agentEAndOLim: json['AGENT_E_AND_O_LIM'] as String?,
      agentEmailAddr: json['AGENT_EMAIL_ADDR'] as String?,
      agentComparativeRater: json['AGENT_COMPARATIVE_RATER'] as String?,
      agentNotifyMethod: json['AGENT_NOTIFY_METHOD'] as String?,
      agentPremVolume: json['AGENT_PREM_VOLUME'] as String?,
      agentMktgGrade: json['AGENT_MKTG_GRADE'] as String?,
      agentUwGrade: json['AGENT_UW_GRADE'] as String?,
      agentContractDate: json['AGENT_CONTRACT_DATE'] as String?,
      agentContractVersionNum: json['AGENT_CONTRACT_VERSION_NUM'] as String?,
      agentSunOpenTime: json['AGENT_SUN_OPEN_TIME'] as String?,
      agentSunCloseTime: json['AGENT_SUN_CLOSE_TIME'] as String?,
      agentMonOpenTime: json['AGENT_MON_OPEN_TIME'] as String?,
      agentMonCloseTime: json['AGENT_MON_CLOSE_TIME'] as String?,
      agentTuesOpenTime: json['AGENT_TUES_OPEN_TIME'] as String?,
      agentTuesCloseTime: json['AGENT_TUES_CLOSE_TIME'] as String?,
      agentWedOpenTime: json['AGENT_WED_OPEN_TIME'] as String?,
      agentWedCloseTime: json['AGENT_WED_CLOSE_TIME'] as String?,
      agentThurOpenTime: json['AGENT_THUR_OPEN_TIME'] as String?,
      agentThurCloseTime: json['AGENT_THUR_CLOSE_TIME'] as String?,
      agentFriOpenTime: json['AGENT_FRI_OPEN_TIME'] as String?,
      agentFriCloseTime: json['AGENT_FRI_CLOSE_TIME'] as String?,
      agentSatOpenTime: json['AGENT_SAT_OPEN_TIME'] as String?,
      agentSatCloseTime: json['AGENT_SAT_CLOSE_TIME'] as String?,
      agentCheckinEnabled: json['AGENT_CHECKIN_ENABLED'] as String?,
      agentId: json['agent_id']?.toString(),
      callplanTotalCheckins: json['callplan_total_checkins']?.toString(),
      callplanTotalCheckinsByCurrentRep: json['callplan_total_checkins_by_current_rep']?.toString(),
      callplanLastVisitDate: json['callplan_last_visit_date']?.toString(),
      callplanLastVisitByRepDate: json['callplan_last_visit_by_rep_date']?.toString(),
      officeCount: json['Office Count']?.toString(),
      masterCount: json['Master Count']?.toString(),
      officers: officers,
      contacts: contacts,
      agentNotes: agentNotes,
      agentMarketingAdviceNotes: agentMarketingAdviceNotes,
      agentCompetitors: agentCompetitors,
      recentPolicies: recentPolicies,
      rawData: json,
    );
  }

  Map<String, dynamic> toJson() {
    final json = Map<String, dynamic>.from(rawData);
    
    // Update with model fields
    json['AGENT_NUMBER'] = agentNumber;
    json['AGENT_AGENCY_CODE'] = agentAgencyCode;
    json['AGENT_MASTER_GROUP_CODE'] = agentMasterGroupCode;
    json['AGENT_NAME1'] = agentName1;
    json['AGENT_MAIL_ADDR'] = agentMailAddr;
    json['AGENT_MAIL_CITY'] = agentMailCity;
    json['AGENT_MAIL_ST'] = agentMailSt;
    json['AGENT_MAIL_ZIP1'] = agentMailZip1;
    json['AGENT_MAIL_ZIP2'] = agentMailZip2;
    json['AGENT_PH_AREA'] = agentPhArea;
    json['AGENT_PH_NBR1'] = agentPhNbr1;
    json['AGENT_PH_NBR2'] = agentPhNbr2;
    json['AGENT_FAX_AREA'] = agentFaxArea;
    json['AGENT_FAX_NBR1'] = agentFaxNbr1;
    json['AGENT_FAX_NBR2'] = agentFaxNbr2;
    json['agent_current_status'] = agentCurrentStatus;
    json['AGENT_STATUS'] = agentStatus;
    json['AGENT_SUSP_CODE'] = agentSuspCode;
    json['AGENT_SUSP_REASON'] = agentSuspReason;
    json['AGENT_SUSP_DATE'] = agentSuspDate;
    json['AGENT_1099_TYPE'] = agent1099Type;
    json['AGENT_TAX_NAME'] = agentTaxName;
    json['AGENT_PHY_ADDR1'] = agentPhyAddr1;
    json['AGENT_PHY_ADDR2'] = agentPhyAddr2;
    json['AGENT_PHY_CITY'] = agentPhyCity;
    json['AGENT_PHY_ST'] = agentPhySt;
    json['AGENT_PHY_ZIP1'] = agentPhyZip1;
    json['AGENT_PHY_ZIP2'] = agentPhyZip2;
    json['AGENT_PHY_COUNTY'] = agentPhyCounty;
    json['AGENT_PHY_LATITUDE'] = agentPhyLatitude;
    json['AGENT_PHY_LONGITUDE'] = agentPhyLongitude;
    json['AGENT_LAT_LONG_STATUS'] = agentLatLongStatus;
    json['AGENT_MKT_REP'] = agentMktRep;
    json['marketing_rep'] = marketingRep;
    json['marketing_rep_full_name'] = marketingRepFullName;
    json['marketing_rep_email'] = marketingRepEmail;
    json['AGENT_E_AND_O'] = agentEAndO;
    json['AGENT_E_AND_O_LIM'] = agentEAndOLim;
    json['AGENT_EMAIL_ADDR'] = agentEmailAddr;
    json['AGENT_COMPARATIVE_RATER'] = agentComparativeRater;
    json['AGENT_NOTIFY_METHOD'] = agentNotifyMethod;
    json['AGENT_PREM_VOLUME'] = agentPremVolume;
    json['AGENT_MKTG_GRADE'] = agentMktgGrade;
    json['AGENT_UW_GRADE'] = agentUwGrade;
    json['AGENT_CONTRACT_DATE'] = agentContractDate;
    json['AGENT_CONTRACT_VERSION_NUM'] = agentContractVersionNum;
    json['AGENT_SUN_OPEN_TIME'] = agentSunOpenTime;
    json['AGENT_SUN_CLOSE_TIME'] = agentSunCloseTime;
    json['AGENT_MON_OPEN_TIME'] = agentMonOpenTime;
    json['AGENT_MON_CLOSE_TIME'] = agentMonCloseTime;
    json['AGENT_TUES_OPEN_TIME'] = agentTuesOpenTime;
    json['AGENT_TUES_CLOSE_TIME'] = agentTuesCloseTime;
    json['AGENT_WED_OPEN_TIME'] = agentWedOpenTime;
    json['AGENT_WED_CLOSE_TIME'] = agentWedCloseTime;
    json['AGENT_THUR_OPEN_TIME'] = agentThurOpenTime;
    json['AGENT_THUR_CLOSE_TIME'] = agentThurCloseTime;
    json['AGENT_FRI_OPEN_TIME'] = agentFriOpenTime;
    json['AGENT_FRI_CLOSE_TIME'] = agentFriCloseTime;
    json['AGENT_SAT_OPEN_TIME'] = agentSatOpenTime;
    json['AGENT_SAT_CLOSE_TIME'] = agentSatCloseTime;
    json['AGENT_CHECKIN_ENABLED'] = agentCheckinEnabled;
    json['agent_id'] = agentId;
    json['callplan_total_checkins'] = callplanTotalCheckins;
    json['callplan_total_checkins_by_current_rep'] = callplanTotalCheckinsByCurrentRep;
    json['callplan_last_visit_date'] = callplanLastVisitDate;
    json['callplan_last_visit_by_rep_date'] = callplanLastVisitByRepDate;
    json['Office Count'] = officeCount;
    json['Master Count'] = masterCount;
    json['Officers'] = officers.map((o) => o.toJson()).toList();
    json['Contacts'] = contacts.map((c) => c.toJson()).toList();
    json['AGENT_NOTES'] = agentNotes.map((n) => n.toJson()).toList();
    json['AGENT_MARKETING_ADVICE_NOTES'] = agentMarketingAdviceNotes;
    json['AGENT_COMPETITORS'] = agentCompetitors.map((c) => c.toJson()).toList();
    json['RECENT_POLICIES'] = recentPolicies;
    
    return json;
  }
}
