export type SettingsFormAiFieldUpdateOutcome = {
  fieldName: string;
  label: string;
  status:
    | 'APPLIED'
    | 'REJECTED_EDITED_BY_USER'
    | 'REJECTED_UNKNOWN_ICON'
    | 'REJECTED_BY_FORM';
};
