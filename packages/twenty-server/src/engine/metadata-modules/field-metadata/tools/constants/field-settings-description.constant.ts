export const FIELD_SETTINGS_DESCRIPTION = [
  'How the field displays its values, by field type.',
  "NUMBER: { decimals, type: 'number' | 'percentage' | 'shortNumber' }; 'percentage' shows the value times 100 with %, 'shortNumber' shows compact values (1.2k) and ignores decimals.",
  "CURRENCY: { format: 'short' | 'full', decimals }; 'short', the default, shows compact amounts (12.34 as 12.3, 1234 as 1.2k) and ignores decimals, so exact amounts need format 'full' with decimals (2 for cents).",
  "DATE and DATE_TIME: { displayFormat: 'RELATIVE' | 'USER_SETTINGS' | 'CUSTOM', customUnicodeDateFormat }, the format (e.g. 'yyyy-MM-dd') only with CUSTOM.",
  'TEXT: { displayedMaxRows }. LINKS, EMAILS, PHONES, ARRAY and FILES: { maxNumberOfValues }.',
  'On update, settings replace the current ones as a whole: read them with get_field_metadata and send them back with your change.',
].join(' ');
