/// SMS request model
class SmsRequestModel {
  final String text;
  final List<String> to;
  final String mo;
  final String from;

  SmsRequestModel({
    required this.text,
    required this.to,
    required this.mo,
    required this.from,
  });

  Map<String, dynamic> toJson() {
    return {
      'text': text,
      'to': to,
      'mo': mo,
      'from': from,
    };
  }
}
