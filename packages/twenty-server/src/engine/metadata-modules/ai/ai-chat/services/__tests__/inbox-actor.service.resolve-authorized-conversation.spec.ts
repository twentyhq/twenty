import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';

const LIMITS: AccessLimit[] = [{ type: 'agent', agentId: 'agent-id' }];

const resolveAuthContext = async (limits?: AccessLimit[]) => {
  const service = new InboxActorService(
    {} as never,
    {} as never,
    {} as never,
    {
      getWritableThread: jest.fn().mockResolvedValue({ deletedAt: null }),
    } as never,
    {
      resolve: jest.fn().mockResolvedValue({
        type: 'user',
        workspace: { id: 'workspace-id' },
        workspaceMemberId: 'workspace-member-id',
      }),
    } as never,
    { hasPermissionFlag: jest.fn().mockResolvedValue(true) } as never,
    { findRoleIds: jest.fn().mockResolvedValue(['role-id']) } as never,
  );

  return (
    await service.resolveAuthorizedConversation({
      workspaceId: 'workspace-id',
      threadId: 'thread-id',
      sender: {
        userWorkspaceId: 'user-workspace-id',
        applicationId: null,
        limits,
      },
    })
  ).authContext;
};

describe('InboxActorService resolveAuthorizedConversation', () => {
  it('narrows the turn by the limits of its sender', async () => {
    await expect(resolveAuthContext(LIMITS)).resolves.toMatchObject({
      workspaceMemberId: 'workspace-member-id',
      limits: LIMITS,
    });
  });

  it('leaves a sender without limits as the member', async () => {
    await expect(resolveAuthContext()).resolves.not.toHaveProperty('limits');
  });
});
