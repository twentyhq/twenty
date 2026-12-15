import { type InboxThreadParticipantFieldsFragment } from '@/ai-chat/threads/types/InboxThreadParticipantFieldsFragment';

export type AiChatThreadParticipants = {
  isLoaded: boolean;
  rowsByThreadId: Record<string, InboxThreadParticipantFieldsFragment>;
};
