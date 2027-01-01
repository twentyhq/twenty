import { INBOX_THREAD_RECORD_FIELD_DISPLAY_OVERRIDES } from '@/inbox/constants/InboxThreadRecordFieldDisplayOverrides';
import { type RecordFieldDisplayOverride } from '@/object-record/record-field/ui/types/RecordFieldDisplayOverride';

export const RECORD_FIELD_DISPLAY_OVERRIDES: RecordFieldDisplayOverride[] = [
  ...INBOX_THREAD_RECORD_FIELD_DISPLAY_OVERRIDES,
];
