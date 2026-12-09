import { getAiChatThreadSelectAllActionFilter } from '@/ai-chat/threads/utils/getAiChatThreadSelectAllActionFilter';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

describe('getAiChatThreadSelectAllActionFilter', () => {
  it('skips direct messages and threads assigned to the member when unsubscribing', () => {
    expect(
      getAiChatThreadSelectAllActionFilter({
        action: AgentChatInboxAction.UNSUBSCRIBE,
        currentWorkspaceMemberId: 'member',
      }),
    ).toEqual({
      conversationType: { neq: 'DIRECT_MESSAGE' },
      or: [{ assigneeId: { is: 'NULL' } }, { assigneeId: { neq: 'member' } }],
    });
  });

  it('keeps every matching thread for triage actions', () => {
    expect(
      getAiChatThreadSelectAllActionFilter({
        action: AgentChatInboxAction.ARCHIVE,
        currentWorkspaceMemberId: 'member',
      }),
    ).toEqual({});
  });
});
