import { type ObjectRecord } from 'twenty-shared/types';
import { type InboxThreadParticipantFieldsFragment } from '@/ai-chat/threads/types/InboxThreadParticipantFieldsFragment';

export const getAiChatThreadParticipantFromRecord = (
  record: ObjectRecord,
): InboxThreadParticipantFieldsFragment => ({
  __typename: 'AgentChatThreadParticipant',
  id: record.id,
  threadId: record.threadId,
  lastReadAt: record.lastReadAt ?? null,
  archivedAt: record.archivedAt ?? null,
  snoozedUntil: record.snoozedUntil ?? null,
  isSubscribed: record.isSubscribed ?? true,
  lastMentionedAt: record.lastMentionedAt ?? null,
  mentionsResolvedAt: record.mentionsResolvedAt ?? null,
  updatedAt: record.updatedAt,
});
