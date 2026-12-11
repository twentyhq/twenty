import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { isAgentChatInboxActionApplicableToThread } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-inbox-action-applicable-to-thread.util';

const MEMBER_ID = 'member';

describe('isAgentChatInboxActionApplicableToThread', () => {
  it.each([
    [AgentChatInboxAction.SUBSCRIBE, 'STANDARD', null, true],
    [AgentChatInboxAction.SUBSCRIBE, 'DIRECT_MESSAGE', null, false],
    [AgentChatInboxAction.UNSUBSCRIBE, 'STANDARD', 'someone-else', true],
    [AgentChatInboxAction.UNSUBSCRIBE, 'STANDARD', MEMBER_ID, false],
    [AgentChatInboxAction.UNSUBSCRIBE, 'DIRECT_MESSAGE', null, false],
    [AgentChatInboxAction.ARCHIVE, 'DIRECT_MESSAGE', MEMBER_ID, true],
  ] as const)(
    '%s on a %s chat assigned to %s applies: %s',
    (action, conversationType, assigneeId, isApplicable) => {
      expect(
        isAgentChatInboxActionApplicableToThread({
          action,
          thread: {
            conversationType: AgentChatThreadConversationType[conversationType],
            assigneeId,
          },
          workspaceMemberId: MEMBER_ID,
        }),
      ).toBe(isApplicable);
    },
  );
});
