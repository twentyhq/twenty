import {
  INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
  INBOX_ASSISTANT_NAME,
  formatRecordReference,
} from 'twenty-shared/ai';

export const INBOX_ASSISTANT_MENTION = formatRecordReference({
  objectNameSingular: INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
  recordId: INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
  displayName: INBOX_ASSISTANT_NAME,
});
