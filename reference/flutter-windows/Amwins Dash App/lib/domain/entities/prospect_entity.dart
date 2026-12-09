class ProspectEntity {
  final String agency;
  final String contact;
  final String rank;
  final String address;
  final String city;
  final String state;
  final String county;
  final String zip;
  final String country;
  final String phone;
  final String email;
  final String note;

  const ProspectEntity({
    required this.agency,
    required this.contact,
    required this.rank,
    required this.address,
    required this.city,
    required this.state,
    required this.county,
    required this.zip,
    required this.country,
    required this.phone,
    required this.email,
    required this.note,
  });

  Map<String, dynamic> toJson() {
    return {
      'agency': agency,
      'contact': contact,
      'rank': rank,
      'address': address,
      'city': city,
      'state': state,
      'county': county,
      'zip': zip,
      'country': country,
      'phone': phone,
      'email': email,
      'note': note,
    };
  }

  factory ProspectEntity.fromJson(Map<String, dynamic> json) {
    return ProspectEntity(
      agency: json['agency']?.toString() ?? '',
      contact: json['contact']?.toString() ?? '',
      rank: json['rank']?.toString() ?? '',
      address: json['address']?.toString() ?? '',
      city: json['city']?.toString() ?? '',
      state: json['state']?.toString() ?? '',
      county: json['county']?.toString() ?? '',
      zip: json['zip']?.toString() ?? '',
      country: json['country']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      note: json['note']?.toString() ?? '',
    );
  }
}
