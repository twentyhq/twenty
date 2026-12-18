import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildAgentInboxExistingThreadWriteCheck } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-inbox-existing-thread-write-check.util';

const memberBoundAuthContext = {
  type: 'user',
  workspaceMemberId: 'workspace-member-id',
  application: { id: 'application-id' },
} as AgentInboxCallerAuthContext;

const applicationAuthContext = {
  type: 'application',
  application: { id: 'application-id' },
} as AgentInboxCallerAuthContext;

describe('buildAgentInboxExistingThreadWriteCheck', () => {
  it('checks an existing conversation against the member a token is bound to', async () => {
    const assertThreadIsWritableOrThrow = jest
      .fn()
      .mockResolvedValue(undefined);

    await buildAgentInboxExistingThreadWriteCheck({
      authContext: memberBoundAuthContext,
      assertThreadIsWritableOrThrow,
    })?.('thread-id');

    expect(assertThreadIsWritableOrThrow).toHaveBeenCalledWith({
      authContext: memberBoundAuthContext,
      threadId: 'thread-id',
    });
  });

  it('fails the send when the member cannot write the conversation', async () => {
    const check = buildAgentInboxExistingThreadWriteCheck({
      authContext: memberBoundAuthContext,
      assertThreadIsWritableOrThrow: jest
        .fn()
        .mockRejectedValue(new Error('Thread not found')),
    });

    await expect(check?.('thread-id')).rejects.toThrow('Thread not found');
  });

  it('leaves the conversations an application token sends to unchecked', () => {
    expect(
      buildAgentInboxExistingThreadWriteCheck({
        authContext: applicationAuthContext,
        assertThreadIsWritableOrThrow: jest.fn(),
      }),
    ).toBeUndefined();
  });
});
