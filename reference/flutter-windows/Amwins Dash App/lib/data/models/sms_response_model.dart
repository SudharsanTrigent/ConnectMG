/// SMS response model
class SmsResponseModel {
  final Map<String, dynamic> data;

  SmsResponseModel({required this.data});

  factory SmsResponseModel.fromJson(Map<String, dynamic> json) {
    return SmsResponseModel(data: json);
  }
}
