import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';

export const buildInboxThreadParticipantLockKey = ({
  workspaceId,
  threadId,
  workspaceMemberId,
}: InboxThreadAccessArgs): string =>
  `agent-chat-thread-participant:${workspaceId}:${threadId}:${workspaceMemberId}`;
