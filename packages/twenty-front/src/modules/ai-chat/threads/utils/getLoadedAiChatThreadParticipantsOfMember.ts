import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { getAiChatThreadParticipantFromRecord } from '@/ai-chat/threads/utils/getAiChatThreadParticipantFromRecord';

export const getLoadedAiChatThreadParticipantsOfMember = ({
  loadedThreads,
  workspaceMemberId,
}: {
  loadedThreads: LoadedAiChatThread[];
  workspaceMemberId: string | undefined;
}) =>
  loadedThreads
    .flatMap(({ participants }) => participants ?? [])
    .filter(
      (participant) => participant.workspaceMemberId === workspaceMemberId,
    )
    .map(getAiChatThreadParticipantFromRecord);
