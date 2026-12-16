/// Agent note model for agent access response
class AgentNoteModel {
  final String? notesLines;
  final String? notesSubject;
  final String? notesDate;
  final String? notesCreateUser;
  final String? notesCreateDate;
  final String? notesCreateTime;

  AgentNoteModel({
    this.notesLines,
    this.notesSubject,
    this.notesDate,
    this.notesCreateUser,
    this.notesCreateDate,
    this.notesCreateTime,
  });

  factory AgentNoteModel.fromJson(Map<String, dynamic> json) {
    return AgentNoteModel(
      notesLines: json['NOTES_LINES'] as String?,
      notesSubject: json['NOTES_SUBJECT'] as String?,
      notesDate: json['NOTES_DATE'] as String?,
      notesCreateUser: json['NOTES_CREATE_USER'] as String?,
      notesCreateDate: json['NOTES_CREATE_DATE'] as String?,
      notesCreateTime: json['NOTES_CREATE_TIME'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'NOTES_LINES': notesLines,
      'NOTES_SUBJECT': notesSubject,
      'NOTES_DATE': notesDate,
      'NOTES_CREATE_USER': notesCreateUser,
      'NOTES_CREATE_DATE': notesCreateDate,
      'NOTES_CREATE_TIME': notesCreateTime,
    };
  }
}
