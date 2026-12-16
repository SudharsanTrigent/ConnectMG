import 'dart:io';

import 'package:dash/core/services/user_data_service.dart';
import 'package:url_launcher/url_launcher.dart';

/// Client-side email helper.
///
/// Prefer the installed desktop mail app (Outlook / default mailto handler).
/// If none is available, open a web compose draft in Chrome (or the default
/// browser). Desktop "logged in" state cannot be detected from the app;
/// the native client itself will prompt to sign in if needed.
class EmailService {
  final UserDataService _userDataService;

  EmailService(this._userDataService);

  static final RegExp _emailPattern = RegExp(
    r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$',
  );

  bool isEmailValid(String? email) {
    if (email == null) return false;
    final trimmed = email.trim();
    if (trimmed.isEmpty) return false;
    return _emailPattern.hasMatch(trimmed);
  }

  /// Sender email from SharedPreferences / user_data
  String? getSenderEmail() {
    return _userDataService.getEmail();
  }

  String? getSenderName() {
    return _userDataService.getFullName();
  }

  /// Default subject for a marketing-rep visit email
  String buildDefaultSubject(String agentName) {
    final name = agentName.trim().isEmpty ? 'your agency' : agentName.trim();
    return 'Visit follow-up – $name';
  }

  /// Default body for a marketing-rep approaching to meet the agent
  String buildDefaultBody({
    required String agentName,
  }) {
    final name = agentName.trim().isEmpty ? 'there' : agentName.trim();
    final repName = (getSenderName() ?? '').trim();
    final signOff =
        repName.isNotEmpty ? repName : 'Your Amwins Marketing Representative';

    return 'Hello $name,\n\n'
        'I am your Amwins marketing representative and would like to schedule '
        'a visit with your agency. I am looking forward to discussing products, '
        'opportunities, and how we can better support your team.\n\n'
        'Please let me know a convenient time to meet.\n\n'
        'Thank you,\n'
        '$signOff';
  }

  /// Opens a draft via desktop mail app when available; otherwise Chrome/web.
  Future<bool> openMailDraft({
    required String toEmail,
    required String subject,
    required String body,
  }) async {
    if (!isEmailValid(toEmail)) {
      return false;
    }

    final to = toEmail.trim();

    // 1) Prefer installed / registered desktop mail client
    if (await _hasNativeMailClient()) {
      final openedNative = await _openMailto(
        toEmail: to,
        subject: subject,
        body: body,
      );
      if (openedNative) {
        print('EmailService: Opened draft in desktop mail app');
        return true;
      }
      print(
        'EmailService: Desktop mail app available but mailto failed; '
        'falling back to Chrome/web',
      );
    } else {
      print(
        'EmailService: No desktop mail app detected; '
        'opening Chrome/web compose',
      );
    }

    // 2) Fallback: Chrome (or default browser) web compose
    return _openWebCompose(
      toEmail: to,
      subject: subject,
      body: body,
    );
  }

  Future<bool> _openMailto({
    required String toEmail,
    required String subject,
    required String body,
  }) async {
    try {
      final query = _encodeQueryParameters({
        'subject': subject,
        'body': body,
      });
      final uri = Uri(
        scheme: 'mailto',
        path: toEmail,
        query: query,
      );

      if (await canLaunchUrl(uri)) {
        return launchUrl(uri, mode: LaunchMode.externalApplication);
      }
    } catch (e) {
      print('EmailService: mailto launch error: $e');
    }
    return false;
  }

  /// True when a real desktop mail client we can use is available.
  /// On Windows we specifically look for Outlook so we don't treat the
  /// unused built-in Mail stub as a successful "logged-in" app.
  Future<bool> _hasNativeMailClient() async {
    if (Platform.isWindows) {
      return _isOutlookInstalled();
    }

    try {
      return await canLaunchUrl(Uri(scheme: 'mailto', path: 'test@example.com'));
    } catch (_) {
      return false;
    }
  }

  Future<bool> _isOutlookInstalled() async {
    final candidates = <String>[
      r'C:\Program Files\Microsoft Office\root\Office16\OUTLOOK.EXE',
      r'C:\Program Files\Microsoft Office\root\Office15\OUTLOOK.EXE',
      r'C:\Program Files (x86)\Microsoft Office\root\Office16\OUTLOOK.EXE',
      r'C:\Program Files (x86)\Microsoft Office\root\Office15\OUTLOOK.EXE',
      r'C:\Program Files\Microsoft Office\Office16\OUTLOOK.EXE',
      r'C:\Program Files\Microsoft Office\Office15\OUTLOOK.EXE',
      r'C:\Program Files (x86)\Microsoft Office\Office16\OUTLOOK.EXE',
      r'C:\Program Files (x86)\Microsoft Office\Office15\OUTLOOK.EXE',
    ];

    for (final path in candidates) {
      try {
        if (await File(path).exists()) {
          return true;
        }
      } catch (_) {
        // continue
      }
    }

    // Fallback: `where outlook` on PATH
    try {
      final result = await Process.run(
        'where',
        ['outlook'],
        runInShell: true,
      );
      if (result.exitCode == 0 &&
          result.stdout.toString().toLowerCase().contains('outlook')) {
        return true;
      }
    } catch (_) {
      // ignore
    }

    return false;
  }

  Future<bool> _openWebCompose({
    required String toEmail,
    required String subject,
    required String body,
  }) async {
    final composeUrl = _buildWebComposeUrl(
      toEmail: toEmail,
      subject: subject,
      body: body,
    );

    // Prefer Chrome when installed
    if (await _openInChrome(composeUrl)) {
      print('EmailService: Opened web compose in Chrome');
      return true;
    }

    // Fallback: default browser
    try {
      final uri = Uri.parse(composeUrl);
      if (await canLaunchUrl(uri)) {
        final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
        if (ok) {
          print('EmailService: Opened web compose in default browser');
        }
        return ok;
      }
    } catch (e) {
      print('EmailService: Default browser launch error: $e');
    }
    return false;
  }

  String _buildWebComposeUrl({
    required String toEmail,
    required String subject,
    required String body,
  }) {
    final from = (getSenderEmail() ?? '').toLowerCase();
    final useGmail = from.endsWith('@gmail.com') ||
        from.endsWith('@googlemail.com');

    if (useGmail) {
      final params = _encodeQueryParameters({
        'view': 'cm',
        'fs': '1',
        'to': toEmail,
        'su': subject,
        'body': body,
      });
      return 'https://mail.google.com/mail/?$params';
    }

    // Default for work accounts: Outlook on the web
    final params = _encodeQueryParameters({
      'to': toEmail,
      'subject': subject,
      'body': body,
    });
    return 'https://outlook.office.com/mail/deeplink/compose?$params';
  }

  Future<bool> _openInChrome(String url) async {
    if (!Platform.isWindows) {
      return false;
    }

    final chromeExe = await _findChromeExecutable();
    if (chromeExe == null) {
      return false;
    }

    try {
      await Process.start(
        chromeExe,
        [url],
        mode: ProcessStartMode.detached,
      );
      return true;
    } catch (e) {
      print('EmailService: Chrome launch error: $e');
      return false;
    }
  }

  Future<String?> _findChromeExecutable() async {
    final localAppData = Platform.environment['LOCALAPPDATA'];
    final candidates = <String>[
      r'C:\Program Files\Google\Chrome\Application\chrome.exe',
      r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
      if (localAppData != null && localAppData.isNotEmpty)
        '$localAppData\\Google\\Chrome\\Application\\chrome.exe',
    ];

    for (final path in candidates) {
      try {
        if (await File(path).exists()) {
          return path;
        }
      } catch (_) {
        // continue
      }
    }

    try {
      final result = await Process.run(
        'where',
        ['chrome'],
        runInShell: true,
      );
      if (result.exitCode == 0) {
        final firstLine = result.stdout
            .toString()
            .split(RegExp(r'\r?\n'))
            .map((l) => l.trim())
            .firstWhere((l) => l.toLowerCase().endsWith('chrome.exe'),
                orElse: () => '');
        if (firstLine.isNotEmpty && await File(firstLine).exists()) {
          return firstLine;
        }
      }
    } catch (_) {
      // ignore
    }

    return null;
  }

  String _encodeQueryParameters(Map<String, String> params) {
    return params.entries
        .map(
          (e) =>
              '${Uri.encodeComponent(e.key)}=${Uri.encodeComponent(e.value)}',
        )
        .join('&');
  }
}
