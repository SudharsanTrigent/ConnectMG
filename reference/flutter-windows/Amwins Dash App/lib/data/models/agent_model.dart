class AgentModel {
  final String name;
  final String address;
  final String code;
  final String city;
  final String state;

  AgentModel({
    required this.name,
    required this.address,
    required this.code,
    required this.city,
    required this.state,
  });

  factory AgentModel.fromJson(Map<String, dynamic> json) {
    final name = _getString(json, [
          'AGT_NAME',
          'agt_name',
          'AGENT_NAME1',
          'agent_name1',
          'AGENT_NAME_1',
          'agent_name_1',
          'AGENT_NAME',
          'agent_name',
          'AGENT_NAME',
          'agent_name',
          'NAME',
          'name',
        ]) ??
        '';

    final code = _getString(json, [
          'AGENT_NUMBER',
          'agent_number',
          'AGT_NUMBER',
          'agt_number',
          'CODE',
          'code',
        ]) ??
        '';

    final city = _getString(json, [
          'CITY',
          'city',
          'AGENT_MAIL_CITY',
          'agent_mail_city',
          'AGENT_CITY',
          'agent_city',
          'AGT_CITY',
          'agt_city',
        ]) ??
        '';

    final state = _getString(json, [
          'STATE',
          'state',
          'ST',
          'st',
          'AGENT_MAIL_ST',
          'agent_mail_st',
          'AGENT_STATE',
          'agent_state',
          'AGT_STATE',
          'agt_state',
        ]) ??
        '';

    final address1 = _getString(json, [
      'ADDRESS',
      'address',
      'AGENT_MAIL_ADDR',
      'agent_mail_addr',
      'ADDRESS_1',
      'address_1',
      'AGENT_ADDRESS1',
      'agent_address1',
      'AGENT_ADDRESS_1',
      'agent_address_1',
      'AGENT_INFO',
      'agent_info',
      'ADDR1',
      'addr1',
      'STREET_ADDRESS',
      'street_address',
      'ADDR_LINE_1',
      'addr_line_1',
    ]);

    final address2 = _getString(json, [
      'ADDRESS_2',
      'address_2',
      'ADDR2',
      'addr2',
      'ADDR_LINE_2',
      'addr_line_2',
    ]);

    final address = [
      if (address1 != null && address1.isNotEmpty) address1,
      if (address2 != null && address2.isNotEmpty) address2,
    ].join(' ').trim();

    return AgentModel(
      name: name,
      address: address,
      code: code,
      city: city,
      state: state,
    );
  }

  static String? _getString(Map<String, dynamic> json, List<String> keys) {
    for (final key in keys) {
      final value = json[key];
      if (value != null) {
        final text = value.toString().trim();
        if (text.isNotEmpty) {
          return text;
        }
      }
    }
    return null;
  }
}
