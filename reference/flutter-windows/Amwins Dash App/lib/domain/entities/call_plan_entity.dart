import 'call_plan_visit_entity.dart';

class CallPlanEntity {
  final List<CallPlanVisitEntity> visits;
  final Map<String, dynamic> rawData;

  CallPlanEntity({
    required this.visits,
    required this.rawData,
  });
}
