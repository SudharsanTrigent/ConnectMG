import 'package:dash/core/constants/api_endpoints.dart';
import 'package:dash/core/services/network_service.dart';
import 'package:dash/core/services/storage_service.dart';
import 'package:dash/data/models/sms_request_model.dart';
import 'package:dash/data/models/sms_response_model.dart';
import 'package:intl/intl.dart';

/// Service for sending SMS messages
class SmsService {
  final NetworkService _networkService;
  final StorageService _storageService;

  SmsService(this._networkService, this._storageService);

  /// Check if mobile number is valid (10 digits)
  bool isMobileNumberValid(String? mobileNumber) {
    if (mobileNumber == null || mobileNumber.isEmpty) {
      return false;
    }
    // Remove any non-digit characters and check if it's 10 digits
    final digitsOnly = mobileNumber.replaceAll(RegExp(r'[^\d]'), '');
    return digitsOnly.length == 10;
  }

  /// Send SMS with agent information
  /// Returns true if successful, false otherwise
  Future<bool> sendAgentSms({
    required String agentName,
    required String agentAddress,
    String? agentNumber,
  }) async {
    try {
      // Get mobile number from storage
      final mobileNumber = _storageService.getMobileNumber();
      
      if (!isMobileNumberValid(mobileNumber)) {
        print('⚠️ SmsService: Invalid or missing mobile number');
        return false;
      }

      // Format current date/time
      final now = DateTime.now();
      final dateFormat = DateFormat('MMM d  h:mm a');
      final formattedDateTime = dateFormat.format(now);

      // Build SMS text
      final smsText = 'DASH CP Visit: ($formattedDateTime)\n'
          '$agentName'
          '${agentNumber != null ? ' ($agentNumber)' : ''}\n'
          '$agentAddress';

      // Format phone number (add +1 prefix)
      final phoneNumber = '+1$mobileNumber';

      // Create request
      final request = SmsRequestModel(
        text: smsText,
        to: [phoneNumber],
        mo: '1',
        from: '19726967052',
      );

      // Send SMS
      final response = await _networkService.post(
        ApiEndpoints.sms,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer _ES1qprGZ4RJEc6x1hCwYT50DMEotzuHZSnycRpXY.lnmvlER6zL5BxaEpV9dFpzg6R.A',
          'X-Version': '1',
        },
        body: request.toJson(),
      );

      final smsResponse = SmsResponseModel.fromJson(response);
      print('✅ SmsService: SMS sent successfully: ${smsResponse.data}');
      return true;
    } catch (e) {
      print('❌ SmsService: Failed to send SMS: $e');
      return false;
    }
  }
}
