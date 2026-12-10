// Deny-by-default allowlist of self-service settings: lifecycle, audit and email columns (notably deletedAt) and relations must go through their own flow.
export const WORKSPACE_MEMBER_SETTINGS_UPDATE_ALLOWED_FIELD_NAMES =
  new Set<string>([
    'name',
    'colorScheme',
    'uiScale',
    'openRecordIn',
    'locale',
    'avatarUrl',
    'jobTitle',
    'calendarStartDay',
    'timeZone',
    'dateFormat',
    'timeFormat',
    'numberFormat',
  ]);
