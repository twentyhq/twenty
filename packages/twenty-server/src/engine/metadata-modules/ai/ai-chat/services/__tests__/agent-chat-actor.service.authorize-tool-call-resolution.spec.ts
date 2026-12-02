import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentChatActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-actor.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';

type Application = NonNullable<RawAuthContext['application']>;

const buildApplication = (
  id: string,
  sourceType: ApplicationRegistrationSourceType,
) => ({ id, sourceType }) as Application;

const OAUTH_CLIENT = buildApplication(
  'oauth-client-id',
  ApplicationRegistrationSourceType.OAUTH_ONLY,
);
const INSTALLED_APP = buildApplication(
  'installed-app-id',
  ApplicationRegistrationSourceType.NPM,
);

// Matches the sibling resolveMessage spec: only the message repository is read here
const buildService = (
  turnPrompt: { senderApplicationId: string | null } | null,
) => {
  const findOne = jest
    .fn()
    .mockResolvedValueOnce({ turnId: 'turn-id' })
    .mockResolvedValueOnce(turnPrompt);

  return {
    findOne,
    service: new AgentChatActorService(
      { findOne } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    ),
  };
};

const buildRequest = ({
  application,
  agentId,
}: {
  application?: Application;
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
    agentId,
  });

const authorize = ({
  turnPrompt,
  request,
  isResumedByAnswerer = true,
}: {
  turnPrompt: { senderApplicationId: string | null } | null;
  request: ReturnType<typeof buildRequest>;
  isResumedByAnswerer?: boolean;
}) =>
  workspaceAuthContextStorage.run(request, () =>
    buildService(turnPrompt).service.authorizeToolCallResolution({
      workspaceId: WORKSPACE_ID,
      threadId: 'thread-id',
      messageId: 'message-id',
      isResumedByAnswerer,
    }),
  );

const forbidden = expect.objectContaining({
  code: AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
});

describe('AgentChatActorService authorizeToolCallResolution', () => {
  it('lets a person in Twenty answer a turn no application started', async () => {
    await expect(
      authorize({ turnPrompt: null, request: buildRequest({}) }),
    ).resolves.toBeUndefined();
  });

  it('lets the application that started a turn answer it', async () => {
    await expect(
      authorize({
        turnPrompt: { senderApplicationId: INSTALLED_APP.id },
        request: buildRequest({ application: INSTALLED_APP }),
      }),
    ).resolves.toBeUndefined();
  });

  it('lets a person signed in through an OAuth client answer a turn no application started', async () => {
    await expect(
      authorize({
        turnPrompt: null,
        request: buildRequest({ application: OAUTH_CLIENT }),
      }),
    ).resolves.toBeUndefined();
  });

  it('refuses an OAuth client when a waiting run, such as a workflow, resumes in its own context', async () => {
    await expect(
      authorize({
        turnPrompt: null,
        request: buildRequest({ application: OAUTH_CLIENT }),
        isResumedByAnswerer: false,
      }),
    ).rejects.toEqual(forbidden);
  });

  it('refuses an installed application acting for the person', async () => {
    await expect(
      authorize({
        turnPrompt: null,
        request: buildRequest({ application: INSTALLED_APP }),
      }),
    ).rejects.toEqual(forbidden);
  });

  it('refuses an OAuth client narrowed to an agent', async () => {
    await expect(
      authorize({
        turnPrompt: null,
        request: buildRequest({
          application: OAUTH_CLIENT,
          agentId: 'agent-id',
        }),
      }),
    ).rejects.toEqual(forbidden);
  });

  it('refuses an OAuth client answering a turn another application started', async () => {
    await expect(
      authorize({
        turnPrompt: { senderApplicationId: INSTALLED_APP.id },
        request: buildRequest({ application: OAUTH_CLIENT }),
      }),
    ).rejects.toEqual(forbidden);
  });

  it('reads the turn of the answered message, then the first prompt of that turn', async () => {
    const { findOne, service } = buildService(null);

    await workspaceAuthContextStorage.run(buildRequest({}), () =>
      service.authorizeToolCallResolution({
        workspaceId: WORKSPACE_ID,
        threadId: 'thread-id',
        messageId: 'message-id',
        isResumedByAnswerer: true,
      }),
    );

    expect(findOne).toHaveBeenCalledTimes(2);
    expect(findOne).toHaveBeenNthCalledWith(1, WORKSPACE_ID, {
      where: {
        id: 'message-id',
        threadId: 'thread-id',
        role: AgentMessageRole.ASSISTANT,
      },
      select: ['turnId'],
    });
    expect(findOne).toHaveBeenNthCalledWith(2, WORKSPACE_ID, {
      where: {
        threadId: 'thread-id',
        turnId: 'turn-id',
        role: AgentMessageRole.USER,
      },
      select: ['senderApplicationId'],
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  });
});
