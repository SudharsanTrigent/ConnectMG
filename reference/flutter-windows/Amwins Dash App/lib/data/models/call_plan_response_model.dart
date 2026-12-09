import 'call_plan_visit_model.dart';

class CallPlanResponseModel {
  final List<CallPlanVisitModel> visits;
  final Map<String, dynamic> rawData;

  CallPlanResponseModel({
    required this.visits,
    required this.rawData,
  });

  factory CallPlanResponseModel.fromJson(dynamic json) {
    // Handle case where json might be a List (shouldn't happen after network service fix, but be safe)
    if (json is List) {
      // If it's an empty list, return empty response
      if (json.isEmpty) {
        return CallPlanResponseModel(
          visits: [],
          rawData: <String, dynamic>{},
        );
      }
      // If it's a non-empty list, try to convert first item or wrap it
      // This is unlikely but handle it gracefully
      return CallPlanResponseModel(
        visits: [],
        rawData: <String, dynamic>{'data': json},
      );
    }
    
    // Ensure json is a Map
    if (json is! Map<String, dynamic>) {
      // If it's not a Map, wrap it or return empty
      return CallPlanResponseModel(
        visits: [],
        rawData: <String, dynamic>{},
      );
    }
    
    final visits = <CallPlanVisitModel>[];

    json.forEach((key, value) {
      if (value is List) {
        for (final item in value) {
          if (item is Map<String, dynamic>) {
            visits.add(CallPlanVisitModel.fromJson(item));
          }
        }
      }
    });

    return CallPlanResponseModel(
      visits: visits,
      rawData: json,
    );
  }
}
