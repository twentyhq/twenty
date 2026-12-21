import { type InboxThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-row.type';

export type InboxThreadParticipantWrite = {
  before: InboxThreadParticipantRow | null;
  after: InboxThreadParticipantRow;
};
