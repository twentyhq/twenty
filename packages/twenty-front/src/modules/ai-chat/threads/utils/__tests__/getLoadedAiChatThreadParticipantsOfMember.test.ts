import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { getLoadedAiChatThreadParticipantsOfMember } from '@/ai-chat/threads/utils/getLoadedAiChatThreadParticipantsOfMember';

const LOADED_AT = '2026-10-01T10:00:00.000Z';

const buildThread = ({
  id,
  participantWorkspaceMemberIds,
}: {
  id: string;
  participantWorkspaceMemberIds?: string[];
}): LoadedAiChatThread => ({
  __typename: 'InboxThread',
  id,
  title: id,
  deletedAt: null,
  createdAt: LOADED_AT,
  updatedAt: LOADED_AT,
  participants: participantWorkspaceMemberIds?.map((workspaceMemberId) => ({
    __typename: 'InboxThreadParticipant',
    id: `${id}-${workspaceMemberId}`,
    threadId: id,
    workspaceMemberId,
    updatedAt: LOADED_AT,
  })),
});

describe('getLoadedAiChatThreadParticipantsOfMember', () => {
  it('keeps the member’s own row of each thread', () => {
    expect(
      getLoadedAiChatThreadParticipantsOfMember({
        loadedThreads: [
          buildThread({
            id: 'first',
            participantWorkspaceMemberIds: ['member', 'other-member'],
          }),
          buildThread({
            id: 'second',
            participantWorkspaceMemberIds: ['other-member'],
          }),
          buildThread({ id: 'third' }),
        ],
        workspaceMemberId: 'member',
      }),
    ).toMatchObject([{ id: 'first-member', threadId: 'first' }]);
  });
});
