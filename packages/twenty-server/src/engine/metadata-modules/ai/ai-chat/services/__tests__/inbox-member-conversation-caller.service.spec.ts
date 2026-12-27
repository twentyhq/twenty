import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { InboxMemberConversationCallerService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-conversation-caller.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';
const CONVERSATION = {
  threadId: 'thread-id',
  sender: { userWorkspaceId: 'user-workspace-id', applicationId: null },
};

const buildService = () => {
  const resolveAuthorizedConversation = jest.fn().mockResolvedValue({
    authContext: {
      type: 'user',
      workspace: { id: WORKSPACE_ID },
      workspaceMemberId: 'workspace-member-id',
      workspaceMember: {
        id: 'workspace-member-id',
        name: { firstName: 'Jane', lastName: 'Doe' },
      },
    },
  });
  const releaseForCaller = jest.fn();
  const service = new InboxMemberConversationCallerService(
    { register: jest.fn() } as never,
    { resolveAuthorizedConversation } as never,
    { releaseForCaller } as never,
  );

  return { service, resolveAuthorizedConversation, releaseForCaller };
};

describe('InboxMemberConversationCallerService', () => {
  it('continues a paused turn as the member, with the rights they hold now', async () => {
    const { service, resolveAuthorizedConversation } = buildService();

    const executionContext = await service.buildExecutionContext({
      workspaceId: WORKSPACE_ID,
      caller: service.buildCaller(CONVERSATION),
    });

    expect(resolveAuthorizedConversation).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      ...CONVERSATION,
    });
    expect(executionContext).toMatchObject({
      authContext: { workspaceMemberId: 'workspace-member-id' },
      turnCreatedBy: {
        workspaceMemberId: 'workspace-member-id',
        context: { isBuiltInAssistant: true },
      },
      userWorkspaceId: 'user-workspace-id',
      conversationViewer: { workspaceMemberId: 'workspace-member-id' },
    });
  });

  it.each([
    [
      'left the workspace',
      new AuthException('gone', AuthExceptionCode.USER_WORKSPACE_NOT_FOUND),
    ],
    [
      'may no longer write in the conversation',
      new AiException('denied', AiExceptionCode.THREAD_NOT_FOUND),
    ],
  ])('gives up a wait whose member %s', async (_, error) => {
    const { service, resolveAuthorizedConversation } = buildService();

    resolveAuthorizedConversation.mockRejectedValue(error);

    await expect(
      service.getWaitingState({
        workspaceId: WORKSPACE_ID,
        caller: service.buildCaller(CONVERSATION),
      }),
    ).resolves.toBe('GONE');
  });

  it('keeps a wait it could not check', async () => {
    const { service, resolveAuthorizedConversation } = buildService();

    resolveAuthorizedConversation.mockRejectedValue(new Error('Database down'));

    await expect(
      service.getWaitingState({
        workspaceId: WORKSPACE_ID,
        caller: service.buildCaller(CONVERSATION),
      }),
    ).rejects.toThrow('Database down');
  });

  it('ends every wait of the conversation, whoever started it', async () => {
    const { service, releaseForCaller } = buildService();

    await service.stopWaiting({
      workspaceId: WORKSPACE_ID,
      threadId: 'thread-id',
    });

    expect(releaseForCaller).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      caller: service.buildCaller({ threadId: 'thread-id' } as never),
    });
  });
});
