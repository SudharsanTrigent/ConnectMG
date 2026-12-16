class VisitStatsResponseModel {
  final int visitsCompleted;
  final Map<String, dynamic> rawData;

  VisitStatsResponseModel({
    required this.visitsCompleted,
    required this.rawData,
  });

  factory VisitStatsResponseModel.fromJson(Map<String, dynamic> json) {
    return VisitStatsResponseModel(
      visitsCompleted:
          int.tryParse(json['visits_completed']?.toString() ?? '0') ?? 0,
      rawData: json,
    );
  }
}
