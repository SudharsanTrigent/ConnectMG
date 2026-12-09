/// Predefined email templates for the compose email modal.
///
/// Merge fields use {{Field_Name}} syntax and are replaced by [apply].
class EmailTemplate {
  final String label;
  final String subject;
  final String body;

  const EmailTemplate({
    required this.label,
    required this.subject,
    required this.body,
  });

  /// Replaces {{Field}} tokens. Missing or empty values become "[Field Name]"
  /// so the rep can see and fill in what could not be pulled automatically.
  static String apply(String text, Map<String, String> values) {
    return text.replaceAllMapped(RegExp(r'\{\{(\w+)\}\}'), (m) {
      final key = m.group(1)!;
      final value = (values[key] ?? '').trim();
      return value.isNotEmpty ? value : '[${key.replaceAll('_', ' ')}]';
    });
  }
}

class EmailTemplates {
  EmailTemplates._();

  static const EmailTemplate custom = EmailTemplate(
    label: 'Custom Email',
    subject: '',
    body: '',
  );

  static const List<EmailTemplate> all = [
    custom,
    EmailTemplate(
      label: 'Post-Visit Follow-Up',
      subject: 'Thank you for meeting with me',
      body: 'Hi {{Agent_First_Name}},\n\n'
          'Thank you for taking the time to meet with me. I enjoyed the '
          'conversation and appreciated the chance to learn more about your '
          'book and where you are looking for markets or products.\n\n'
          'As discussed, I will follow up on the items we covered. In the '
          'meantime, please reach out if I can help.\n\n'
          'Thanks again, and I look forward to working with you.',
    ),
    EmailTemplate(
      label: 'Loss Ratio Discussion',
      subject: 'Reviewing your loss ratio',
      body: 'Hi {{Agent_First_Name}},\n\n'
          'I wanted to share an update on the loss experience for '
          '{{Agency_Name}}. For {{Reporting_Period}}, the loss ratio is '
          '{{Loss_Ratio}}, which is above our target range.\n\n'
          'I would like to work with you on a plan to improve results, such '
          'as reviewing class and risk selection, underwriting guidelines and '
          'the policies driving the losses. Could we set up a short call this '
          'week or next to go through it together?\n\n'
          'I appreciate the partnership and want to help us get this back on '
          'track.',
    ),
    EmailTemplate(
      label: 'Production Check-In',
      subject: 'Checking in on production',
      body: 'Hi {{Agent_First_Name}},\n\n'
          'I was reviewing production for your agency and wanted to connect. '
          'Year to date, written premium is {{YTD_Premium}}.\n\n'
          'I would like to hear what you are seeing in your market and where '
          'we can help, whether that is appetite, rates, or new products. Do '
          'you have time for a quick call to talk through opportunities?\n\n'
          'Thank you for your business.',
    ),
  ];
}