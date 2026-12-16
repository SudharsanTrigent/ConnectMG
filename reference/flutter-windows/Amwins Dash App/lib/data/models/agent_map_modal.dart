/// Agent model for API responses
class AgentMapModel {
  final String? visitId;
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
  final String? mktRepFullName;
  final String? mktRepUsername;
  final String? mktRepEmail;
  final String? radius;
  final String? recentNbAppCount;
  final String? agentInfo;
  final String? lastContact;

  AgentMapModel({
    this.visitId,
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
    this.mktRepFullName,
    this.mktRepUsername,
    this.mktRepEmail,
    this.radius,
    this.recentNbAppCount,
    this.agentInfo,
    this.lastContact,
  });

  /// Street, city, and optional ZIP for list rows (matches `agent_zip1` / `AgentZIP`).
  String get streetCityZipLine {
    final zip = (agentZip1 ?? '').trim();
    final base = '${agentAddress1 ?? ''}, ${agentCity ?? ''}';
    if (zip.isEmpty) return base;
    return '$base, ZIP-$zip';
  }

  /// From JSON
  factory AgentMapModel.fromJson(Map<String, dynamic> json) {
    return AgentMapModel(
      visitId: json['visit_id']?.toString() ?? json['VisitId']?.toString(),
      distance: json['distance'] != null
          ? (json['distance'] is num
              ? (json['distance'] as num).toDouble()
              : double.tryParse(json['distance'].toString()))
          : null,
      agentNumber: json['agent_number']?.toString() ?? '',
      agentCurrentStatus: json['agent_current_status'] as String?,
      agentStatus: json['agent_status'] as String?,
      agentSuspCode: json['agent_susp_code'] as String?,
      agentSuspDate: json['agent_susp_date'] as String?,
      agentName1: json['agent_name1'] as String? ?? '',
      agentName2: json['agent_name2'] as String?,
      agentAddress1: json['agent_address1'] as String?,
      agentAddress2: json['agent_address2'] as String?,
      agentCity: json['agent_city'] as String?,
      agentState: json['agent_state'] as String?,
      agentZip1: json['agent_zip1'] as String?,
      agentZip2: json['agent_zip2'] as String?,
      lat: json['lat'] as String?,
      long: json['long'] as String?,
      agentLocationLastUpdate: json['agent_location_last_update'] as String?,
      agentPhoneNumber: json['agent_phone_number'] as String?,
      agentFax: json['agent_fax'] as String?,
      agentSunOpenTime: json['agent_sun_open_time'] as String?,
      agentSunCloseTime: json['agent_sun_close_time'] as String?,
      agentMonOpenTime: json['agent_mon_open_time'] as String?,
      agentMonCloseTime: json['agent_mon_close_time'] as String?,
      agentTuesOpenTime: json['agent_tues_open_time'] as String?,
      agentTuesCloseTime: json['agent_tues_close_time'] as String?,
      agentWedOpenTime: json['agent_wed_open_time'] as String?,
      agentWedCloseTime: json['agent_wed_close_time'] as String?,
      agentThurOpenTime: json['agent_thur_open_time'] as String?,
      agentThurCloseTime: json['agent_thur_close_time'] as String?,
      agentFriOpenTime: json['agent_fri_open_time'] as String?,
      agentFriCloseTime: json['agent_fri_close_time'] as String?,
      agentSatOpenTime: json['agent_sat_open_time'] as String?,
      agentSatCloseTime: json['agent_sat_close_time'] as String?,
      agentCheckinEnabled: json['agent_checkin_enabled'] as String?,
      mktRepFullName: json['mkt_rep_full_name'] as String?,
      mktRepUsername: json['mkt_rep_username'] as String?,
      mktRepEmail: json['mkt_rep_email'] as String?,
      radius: json['radius']?.toString(),
      recentNbAppCount: json['recent_nb_app_count']?.toString(),
      agentInfo: json['agent_info'] as String?,
      lastContact: json['last_contact']?.toString(),
    );
  }

  /// To JSON
  Map<String, dynamic> toJson() {
    return {
      'visit_id': visitId,
      'distance': distance,
      'agent_number': agentNumber,
      'agent_current_status': agentCurrentStatus,
      'agent_status': agentStatus,
      'agent_susp_code': agentSuspCode,
      'agent_susp_date': agentSuspDate,
      'agent_name1': agentName1,
      'agent_name2': agentName2,
      'agent_address1': agentAddress1,
      'agent_address2': agentAddress2,
      'agent_city': agentCity,
      'agent_state': agentState,
      'agent_zip1': agentZip1,
      'agent_zip2': agentZip2,
      'lat': lat,
      'long': long,
      'agent_location_last_update': agentLocationLastUpdate,
      'agent_phone_number': agentPhoneNumber,
      'agent_fax': agentFax,
      'agent_sun_open_time': agentSunOpenTime,
      'agent_sun_close_time': agentSunCloseTime,
      'agent_mon_open_time': agentMonOpenTime,
      'agent_mon_close_time': agentMonCloseTime,
      'agent_tues_open_time': agentTuesOpenTime,
      'agent_tues_close_time': agentTuesCloseTime,
      'agent_wed_open_time': agentWedOpenTime,
      'agent_wed_close_time': agentWedCloseTime,
      'agent_thur_open_time': agentThurOpenTime,
      'agent_thur_close_time': agentThurCloseTime,
      'agent_fri_open_time': agentFriOpenTime,
      'agent_fri_close_time': agentFriCloseTime,
      'agent_sat_open_time': agentSatOpenTime,
      'agent_sat_close_time': agentSatCloseTime,
      'agent_checkin_enabled': agentCheckinEnabled,
      'mkt_rep_full_name': mktRepFullName,
      'mkt_rep_username': mktRepUsername,
      'mkt_rep_email': mktRepEmail,
      'radius': radius,
      'recent_nb_app_count': recentNbAppCount,
      'agent_info': agentInfo,
      'last_contact': lastContact,
    };
  }
}

