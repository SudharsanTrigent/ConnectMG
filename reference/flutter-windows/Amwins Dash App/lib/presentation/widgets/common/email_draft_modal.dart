import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/email_templates.dart';
import '../../../core/themes/text_styles.dart';

/// Result returned when user taps Send on the email draft modal
class EmailDraftResult {
  final String subject;
  final String body;

  const EmailDraftResult({
    required this.subject,
    required this.body,
  });
}

/// Modal to review/edit a mailto draft before opening the mail client
class EmailDraftModal {
  /// Returns [EmailDraftResult] on Send, null on Close
  static Future<EmailDraftResult?> show({
    required BuildContext context,
    required String fromEmail,
    required String toEmail,
    Map<String, String> mergeFields = const {},
    bool isFromEmailValid = true,
    bool isToEmailValid = true,
  }) async {
    return showDialog<EmailDraftResult?>(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return _EmailDraftModalContent(
          fromEmail: fromEmail,
          toEmail: toEmail,
          mergeFields: mergeFields,
          isFromEmailValid: isFromEmailValid,
          isToEmailValid: isToEmailValid,
        );
      },
    );
  }
}

class _EmailDraftModalContent extends StatefulWidget {
  final String fromEmail;
  final String toEmail;
  final Map<String, String> mergeFields;
  final bool isFromEmailValid;
  final bool isToEmailValid;

  const _EmailDraftModalContent({
    required this.fromEmail,
    required this.toEmail,
    required this.mergeFields,
    required this.isFromEmailValid,
    required this.isToEmailValid,
  });

  @override
  State<_EmailDraftModalContent> createState() =>
      _EmailDraftModalContentState();
}

class _EmailDraftModalContentState extends State<_EmailDraftModalContent> {
  late final TextEditingController _subjectController;
  late final TextEditingController _bodyController;
  EmailTemplate _selectedTemplate = EmailTemplates.custom;

  void _applyTemplate(EmailTemplate? template) {
    if (template == null) return;
    setState(() {
      _selectedTemplate = template;
      _subjectController.text =
          EmailTemplate.apply(template.subject, widget.mergeFields);
      _bodyController.text =
          EmailTemplate.apply(template.body, widget.mergeFields);
    });
  }

  @override
  void initState() {
    super.initState();
    _subjectController = TextEditingController();
    _bodyController = TextEditingController();
  }

  @override
  void dispose() {
    _subjectController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  bool get _canSend =>
      widget.isFromEmailValid &&
      widget.isToEmailValid &&
      _subjectController.text.trim().isNotEmpty &&
      _bodyController.text.trim().isNotEmpty;

  void _handleClose() {
    Navigator.of(context).pop(null);
  }

  void _handleSend() {
    if (!_canSend) return;
    Navigator.of(context).pop(
      EmailDraftResult(
        subject: _subjectController.text.trim(),
        body: _bodyController.text.trim(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final fieldsEnabled = widget.isFromEmailValid && widget.isToEmailValid;
    final String? warning = !widget.isFromEmailValid
        ? 'Please add your email to perform this action. '
            'You can add it from your profile or after login.'
        : (!widget.isToEmailValid
            ? 'This contact does not have a valid email address on file.'
            : null);

    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
      child: Container(
        width: 480,
        constraints: const BoxConstraints(maxHeight: 560),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(10),
          boxShadow: [
            BoxShadow(
              color: AppColors.black.withValues(alpha: 0.2),
              blurRadius: 16,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Header
            Container(
              padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: AppColors.border)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      'Compose Email',
                      style: AppTextStyles.bodyMedium(context).copyWith(
                        fontWeight: FontWeight.w600,
                        color: AppColors.primaryBlue,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: _handleClose,
                    icon: const Icon(Icons.close, size: 20),
                    color: AppColors.textSecondary,
                    tooltip: 'Close',
                    visualDensity: VisualDensity.compact,
                  ),
                ],
              ),
            ),
            // Body (scrolls only if the window is too short)
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (warning != null) ...[
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 8),
                        decoration: BoxDecoration(
                          color: AppColors.error.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                            color: AppColors.error.withValues(alpha: 0.35),
                          ),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.error_outline,
                                size: 16, color: AppColors.error),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                warning,
                                style: AppTextStyles.bodySmall(context)
                                    .copyWith(
                                  color: AppColors.error,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                    ],
                    _buildReadOnlyField(
                      context,
                      label: 'From',
                      value: widget.isFromEmailValid
                          ? widget.fromEmail
                          : 'Not set',
                    ),
                    const SizedBox(height: 10),
                    _buildReadOnlyField(
                      context,
                      label: 'To',
                      value: widget.toEmail.isEmpty
                          ? 'Not available'
                          : widget.toEmail,
                      isError: !widget.isToEmailValid,
                    ),
                    const SizedBox(height: 10),
                    _buildLabel(context, 'Template'),
                    LayoutBuilder(
                      builder: (context, constraints) => PopupMenuButton<
                          EmailTemplate>(
                        enabled: fieldsEnabled,
                        tooltip: '',
                        padding: EdgeInsets.zero,
                        position: PopupMenuPosition.under,
                        offset: const Offset(0, 4),
                        elevation: 4,
                        color: AppColors.white,
                        surfaceTintColor: Colors.transparent,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(6),
                          side: const BorderSide(color: AppColors.border),
                        ),
                        constraints: BoxConstraints.tightFor(
                          width: constraints.maxWidth,
                        ),
                        onSelected: _applyTemplate,
                        itemBuilder: (_) => EmailTemplates.all.map((t) {
                          final selected = t == _selectedTemplate;
                          return PopupMenuItem<EmailTemplate>(
                            value: t,
                            height: 38,
                            padding:
                                const EdgeInsets.symmetric(horizontal: 12),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    t.label,
                                    overflow: TextOverflow.ellipsis,
                                    style: _fieldStyle(context).copyWith(
                                      color: selected
                                          ? AppColors.primaryBlue
                                          : AppColors.textPrimaryDark,
                                      fontWeight: selected
                                          ? FontWeight.w600
                                          : FontWeight.w400,
                                    ),
                                  ),
                                ),
                                if (selected)
                                  const Icon(Icons.check,
                                      size: 16,
                                      color: AppColors.primaryBlue),
                              ],
                            ),
                          );
                        }).toList(),
                        child: Container(
                          height: 38,
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: fieldsEnabled
                                ? AppColors.white
                                : AppColors.background,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  _selectedTemplate.label,
                                  overflow: TextOverflow.ellipsis,
                                  style: _fieldStyle(context),
                                ),
                              ),
                              const Icon(
                                Icons.keyboard_arrow_down,
                                size: 20,
                                color: AppColors.textSecondary,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),                    const SizedBox(height: 10),
                    _buildLabel(context, 'Subject'),
                    TextField(
                      controller: _subjectController,
                      enabled: fieldsEnabled,
                      decoration: _inputDecoration(context),
                      style: _fieldStyle(context),
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 10),
                    _buildLabel(context, 'Content'),
                    // Grows with content; scrolls inside only past maxLines
                    TextField(
                      controller: _bodyController,
                      enabled: fieldsEnabled,
                      minLines: 6,
                      maxLines: 9,
                      decoration: _inputDecoration(context),
                      style: _fieldStyle(context),
                      onChanged: (_) => setState(() {}),
                    ),
                  ],
                ),
              ),
            ),
            // Footer
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: const BoxDecoration(
                color: AppColors.background,
                border: Border(top: BorderSide(color: AppColors.border)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: _handleClose,
                    child: Text(
                      'Close',
                      style: AppTextStyles.bodyMedium(context).copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton.icon(
                    onPressed: _canSend ? _handleSend : null,
                    icon: const Icon(Icons.send, size: 14),
                    label: Text(
                      'Send',
                      style: AppTextStyles.bodyMedium(context).copyWith(
                        color: _canSend
                            ? AppColors.white
                            : AppColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    style: ElevatedButton.styleFrom(
                      elevation: 0,
                      backgroundColor: AppColors.primaryBlue,
                      foregroundColor: AppColors.white,
                      disabledBackgroundColor: AppColors.border,
                      disabledForegroundColor: AppColors.textSecondary,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 20, vertical: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(6),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  TextStyle _fieldStyle(BuildContext context) =>
      AppTextStyles.bodySmall(context).copyWith(
        color: AppColors.textPrimaryDark,
        fontSize: 13,
      );

  Widget _buildLabel(BuildContext context, String label) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Text(
        label,
        style: AppTextStyles.bodySmall(context).copyWith(
          color: AppColors.textSecondary,
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }

  Widget _buildReadOnlyField(
    BuildContext context, {
    required String label,
    required String value,
    bool isError = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildLabel(context, label),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(
            color: AppColors.background,
            borderRadius: BorderRadius.circular(6),
            border: Border.all(
              color: isError
                  ? AppColors.error.withValues(alpha: 0.6)
                  : AppColors.border,
            ),
          ),
          child: Text(
            value,
            style: _fieldStyle(context).copyWith(
              color: isError ? AppColors.error : AppColors.textPrimaryDark,
            ),
          ),
        ),
      ],
    );
  }

  InputDecoration _inputDecoration(BuildContext context) {
    OutlineInputBorder border(Color c, [double w = 1]) => OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: BorderSide(color: c, width: w),
        );
    return InputDecoration(
      isDense: true,
      filled: true,
      fillColor: AppColors.white,
      border: border(AppColors.border),
      enabledBorder: border(AppColors.border),
      focusedBorder: border(AppColors.primaryBlue, 1.5),
      disabledBorder: border(AppColors.border),
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
    );
  }
}