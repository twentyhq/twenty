import { type AiChatThreadParticipants } from '@/ai-chat/threads/types/AiChatThreadParticipants';
import { type InboxThreadParticipantFieldsFragment } from '@/ai-chat/threads/types/InboxThreadParticipantFieldsFragment';

type ParticipantRows = Record<string, InboxThreadParticipantFieldsFragment>;

export const updateLoadedAiChatThreadParticipantRows =
  (updateRows: (rows: ParticipantRows) => ParticipantRows) =>
  (participants: AiChatThreadParticipants): AiChatThreadParticipants =>
    participants.isLoaded
      ? {
          ...participants,
          rowsByThreadId: updateRows(participants.rowsByThreadId),
        }
      : participants;
