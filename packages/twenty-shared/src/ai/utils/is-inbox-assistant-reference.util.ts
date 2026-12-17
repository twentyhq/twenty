import { INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR } from '../constants/inbox-assistant-mention-object-name-singular.const';

export const isInboxAssistantReference = ({
  kind,
  objectNameSingular,
  recordId,
}: {
  kind: string;
  objectNameSingular?: string;
  recordId?: string;
}): boolean =>
  kind === 'record' &&
  objectNameSingular === INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR &&
  recordId === INBOX_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR;
