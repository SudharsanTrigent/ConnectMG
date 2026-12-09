import 'dart:convert';
import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/data/models/agent_access_response_model.dart';
import 'package:dash/data/models/agent_access_webapp_response_modal.dart';
import 'package:dash/data/models/agent_search_response_model.dart';

/// Remote data source for agent search
abstract class AgentSearchRemoteDataSource {
  Future<AgentSearchResponseModel> searchByName({
    required String searchValue,
    required String fields,
    required String sortOrder,
    required String numAgents,
  });

  Future<AgentAccessResponseModel> verifyAgentNumber({
    required String agentNumber,
  });
  /// Fetch agent access data for summary page
  Future<AgentAccessWebappResponseModal> fetchAgentAccessData({
    required String agentNumber,
  });

  /// Add new contact note
  Future<Map<String, dynamic>> addAgentNote({
    required String agentNumber,
    required Map<String, String> noteData,
  });

  /// Update agent data (rater, email, phone, etc.)
  Future<Map<String, dynamic>> updateAgentData({
    required String agentNumber,
    String? agentComparativeRater,
    String? agentEmailAddr,
    String? agentPhArea,
    String? agentPhNbr1,
    String? agentPhNbr2,
    String? agentPremVolume,
    String? competitors, // Comma-separated competitor IDs (e.g., "1,2,3")
    // Contact fields (1-5)
    String? agentContactName1,
    String? agentContactTitle1,
    String? agentContactEmail1,
    String? agentContactName2,
    String? agentContactTitle2,
    String? agentContactEmail2,
    String? agentContactName3,
    String? agentContactTitle3,
    String? agentContactEmail3,
    String? agentContactName4,
    String? agentContactTitle4,
    String? agentContactEmail4,
    String? agentContactName5,
    String? agentContactTitle5,
    String? agentContactEmail5,
    // Hours fields
    Map<String, String>? hours, // Map of hours fields (e.g., {'agent_mon_open_time': '9300000', ...})
  });
}

class AgentSearchRemoteDataSourceImpl implements AgentSearchRemoteDataSource {
  final NetworkService _networkService;

  AgentSearchRemoteDataSourceImpl(this._networkService);

  @override
  Future<AgentSearchResponseModel> searchByName({
    required String searchValue,
    required String fields,
    required String sortOrder,
    required String numAgents,
  }) async {
    final url = ApiEndpoints.agentSearchUrl;
    final payload = {
      'multi_field_search_value': searchValue,
      'multi_field_search_fields': fields,
      'multi_field_search_sort_order': sortOrder,
      'num_agents': numAgents,
    };
    print('URL: $url');
    print('Payload: $payload');
    
    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );

    return AgentSearchResponseModel.fromJson(response);
  }

  @override
  Future<AgentAccessResponseModel> verifyAgentNumber({
    required String agentNumber,
  }) async {
    final url = ApiEndpoints.agentAccessUrl;
    final payload = {
      'action': 'agentAccess',
      'agent_number': agentNumber,
    };
    print('URL: $url');
    print('Payload: $payload');
    
    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );

    return AgentAccessResponseModel.fromJson(response);
  }

  @override
  Future<AgentAccessWebappResponseModal> fetchAgentAccessData({
    required String agentNumber,
  }) async {
    final url = ApiEndpoints.agentAccessUrl;
    final payload = {
      'action': 'agentAccess',
      'agent_number': agentNumber,
    };
    print('URL: $url');
    print('Payload: $payload');
    
    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: payload,
    );

    return AgentAccessWebappResponseModal.fromJson(response);
  }

  @override
  Future<Map<String, dynamic>> addAgentNote({
    required String agentNumber,
    required Map<String, String> noteData,
  }) async {
    // Convert noteData to JSON string
    final noteDataJson = jsonEncode(noteData);
    
    final body = <String, String>{
      'action': 'agentUpdate',
      'agent_number': agentNumber,
      'new_contact': noteDataJson,
    };

    final url = ApiEndpoints.agentAccessUrl;
    print('URL: $url');
    print('Payload: $body');

    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: body,
    );

    return response as Map<String, dynamic>;
  }

  @override
  Future<Map<String, dynamic>> updateAgentData({
    required String agentNumber,
    String? agentComparativeRater,
    String? agentEmailAddr,
    String? agentPhArea,
    String? agentPhNbr1,
    String? agentPhNbr2,
    String? agentPremVolume,
    String? competitors,
    String? agentContactName1,
    String? agentContactTitle1,
    String? agentContactEmail1,
    String? agentContactName2,
    String? agentContactTitle2,
    String? agentContactEmail2,
    String? agentContactName3,
    String? agentContactTitle3,
    String? agentContactEmail3,
    String? agentContactName4,
    String? agentContactTitle4,
    String? agentContactEmail4,
    String? agentContactName5,
    String? agentContactTitle5,
    String? agentContactEmail5,
    Map<String, String>? hours,
  }) async {
    final body = <String, String>{
      'action': 'agentUpdate',
      'agent_number': agentNumber,
    };

    // Add optional fields only if they are provided
    if (agentComparativeRater != null) {
      body['agent_comparative_rater'] = agentComparativeRater;
    }
    if (agentEmailAddr != null) {
      body['agent_email_addr'] = agentEmailAddr;
    }
    if (agentPhArea != null) {
      body['agent_ph_area'] = agentPhArea;
    }
    if (agentPhNbr1 != null) {
      body['agent_ph_nbr1'] = agentPhNbr1;
    }
    if (agentPhNbr2 != null) {
      body['agent_ph_nbr2'] = agentPhNbr2;
    }
    if (agentPremVolume != null) {
      body['agent_prem_volume'] = agentPremVolume;
    }
    if (competitors != null) {
      body['competitors'] = competitors;
    }
    
    // Contact fields (1-5)
    if (agentContactName1 != null) {
      body['agent_contact_name1'] = agentContactName1;
    }
    if (agentContactTitle1 != null) {
      body['agent_contact_title1'] = agentContactTitle1;
    }
    if (agentContactEmail1 != null) {
      body['agent_contact_email1'] = agentContactEmail1;
    }
    if (agentContactName2 != null) {
      body['agent_contact_name2'] = agentContactName2;
    }
    if (agentContactTitle2 != null) {
      body['agent_contact_title2'] = agentContactTitle2;
    }
    if (agentContactEmail2 != null) {
      body['agent_contact_email2'] = agentContactEmail2;
    }
    if (agentContactName3 != null) {
      body['agent_contact_name3'] = agentContactName3;
    }
    if (agentContactTitle3 != null) {
      body['agent_contact_title3'] = agentContactTitle3;
    }
    if (agentContactEmail3 != null) {
      body['agent_contact_email3'] = agentContactEmail3;
    }
    if (agentContactName4 != null) {
      body['agent_contact_name4'] = agentContactName4;
    }
    if (agentContactTitle4 != null) {
      body['agent_contact_title4'] = agentContactTitle4;
    }
    if (agentContactEmail4 != null) {
      body['agent_contact_email4'] = agentContactEmail4;
    }
    if (agentContactName5 != null) {
      body['agent_contact_name5'] = agentContactName5;
    }
    if (agentContactTitle5 != null) {
      body['agent_contact_title5'] = agentContactTitle5;
    }
    if (agentContactEmail5 != null) {
      body['agent_contact_email5'] = agentContactEmail5;
    }
    
    // Hours fields
    if (hours != null) {
      hours.forEach((key, value) {
        body[key] = value;
      });
      print('updateAgentData: Hours payload = $hours');
    }

    final url = ApiEndpoints.agentAccessUrl;
    print('URL: $url');
    print('Payload: $body');

    final response = await _networkService.postForm(
      url,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': ApiEndpoints.basicAuth,
      },
      body: body,
    );

    return response as Map<String, dynamic>;
  }
}
