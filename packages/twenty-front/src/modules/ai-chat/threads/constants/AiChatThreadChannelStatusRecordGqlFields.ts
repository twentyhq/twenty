import { type RecordGqlFields } from 'twenty-shared/types';

export const AI_CHAT_THREAD_CHANNEL_STATUS_RECORD_GQL_FIELDS = {
  channelId: true,
  lastActivityAt: true,
  channelArchivedAt: true,
  channelSnoozedUntil: true,
} satisfies RecordGqlFields;
