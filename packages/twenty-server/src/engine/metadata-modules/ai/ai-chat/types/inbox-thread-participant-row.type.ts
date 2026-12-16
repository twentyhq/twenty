import { type InboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-participant.dto';

export type InboxThreadParticipantRow = InboxThreadParticipantDTO & {
  workspaceMemberId: string;
};
