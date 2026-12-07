import { findAgentChatReplyMentionedWorkspaceMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-reply-mentioned-workspace-member-ids.util';

const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const OUTSIDER_ID = '33333333-3333-4333-8333-333333333333';

const mention = (id: string) => `[[record:workspaceMember:${id}:Someone]]`;

describe('findAgentChatReplyMentionedWorkspaceMemberIds', () => {
  it('keeps only the members of the conversation', () => {
    expect(
      findAgentChatReplyMentionedWorkspaceMemberIds({
        replyParts: [
          { type: 'text', text: `${mention(MEMBER_ID)} can you confirm?` },
          { type: 'text', text: mention(OUTSIDER_ID) },
        ],
        threadMemberIds: [MEMBER_ID],
      }),
    ).toEqual([MEMBER_ID]);
  });
});
