import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { AgentChatActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-actor.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';
const THREAD_ID = 'thread-id';
const MESSAGE_ID = 'message-id';
const OAUTH_CLIENT = { id: 'oauth-client-id' } as NonNullable<
  RawAuthContext['application']
>;
const OTHER_APPLICATION_ID = 'other-application-id';

const buildService = (
  turnPrompt: { senderApplicationId: string | null } | null,
) => {
  const findOne = jest
    .fn()
    .mockResolvedValueOnce({ turnId: 'turn-id' })
    .mockResolvedValueOnce(turnPrompt);

  return new AgentChatActorService(
    { findOne } as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
};

const buildRequest = ({
  application,
  applicationAuthorizationId,
  agentId,
}: {
  application?: RawAuthContext['application'];
  applicationAuthorizationId?: string;
  agentId?: string;
}) =>
  buildUserAuthContext({
    workspace: { id: WORKSPACE_ID } as NonNullable<RawAuthContext['workspace']>,
    userWorkspaceId: 'user-workspace-id',
    user: { id: 'user-id' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: 'workspace-member-id',
    workspaceMember: { id: 'workspace-member-id' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
    application,
    applicationAuthorizationId,
    agentId,
  });

const authorize = ({
  service,
  request,
}: {
  service: AgentChatActorService;
  request: ReturnType<typeof buildRequest>;
}) =>
  workspaceAuthContextStorage.run(request, () =>
    service.authorizeToolCallResolution({
      workspaceId: WORKSPACE_ID,
      threadId: THREAD_ID,
      messageId: MESSAGE_ID,
    }),
  );

const forbidden = expect.objectContaining({
  code: AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
});

describe('AgentChatActorService authorizeToolCallResolution', () => {
  it('lets a person in Twenty answer a turn no application started', async () => {
    await expect(
      authorize({ service: buildService(null), request: buildRequest({}) }),
    ).resolves.toBeUndefined();
  });

  it('lets the application that started a turn answer it', async () => {
    await expect(
      authorize({
        service: buildService({ senderApplicationId: OAUTH_CLIENT.id }),
        request: buildRequest({ application: OAUTH_CLIENT }),
      }),
    ).resolves.toBeUndefined();
  });

  it('lets a person signed in through an OAuth client answer a turn no application started', async () => {
    await expect(
      authorize({
        service: buildService(null),
        request: buildRequest({
          application: OAUTH_CLIENT,
          applicationAuthorizationId: 'authorization-id',
        }),
      }),
    ).resolves.toBeUndefined();
  });

  it('refuses an application token with no OAuth grant behind it', async () => {
    await expect(
      authorize({
        service: buildService(null),
        request: buildRequest({ application: OAUTH_CLIENT }),
      }),
    ).rejects.toEqual(forbidden);
  });

  it('refuses an OAuth client narrowed to an agent', async () => {
    await expect(
      authorize({
        service: buildService(null),
        request: buildRequest({
          application: OAUTH_CLIENT,
          applicationAuthorizationId: 'authorization-id',
          agentId: 'agent-id',
        }),
      }),
    ).rejects.toEqual(forbidden);
  });

  it('refuses an OAuth client answering a turn another application started', async () => {
    await expect(
      authorize({
        service: buildService({ senderApplicationId: OTHER_APPLICATION_ID }),
        request: buildRequest({
          application: OAUTH_CLIENT,
          applicationAuthorizationId: 'authorization-id',
        }),
      }),
    ).rejects.toEqual(forbidden);
  });
});
