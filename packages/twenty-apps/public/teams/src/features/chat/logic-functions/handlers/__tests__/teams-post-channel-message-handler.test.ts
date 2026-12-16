import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_ENABLED_APPLICATION_VARIABLE_KEY } from 'src/features/chat/constants/chat-enabled-application-variable-key';
import { TEAMS_GLOBAL_SERVICE_URL } from 'src/features/chat/logic-functions/constants/teams-global-service-url';
import { teamsPostChannelMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-channel-message-handler';
import { TeamsConnectorRequestError } from 'src/features/chat/logic-functions/types/teams-connector-request-error';

const {
  isTenantHeldMock,
  findTenantServiceUrlMock,
  sendTeamsChannelMessageMock,
} = vi.hoisted(() => ({
  isTenantHeldMock: vi.fn(),
  findTenantServiceUrlMock: vi.fn(),
  sendTeamsChannelMessageMock: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace',
  () => ({ isTeamsTenantHeldByWorkspace: isTenantHeldMock }),
);

vi.mock(
  'src/features/chat/logic-functions/data/find-teams-tenant-service-url',
  () => ({ findTeamsTenantServiceUrl: findTenantServiceUrlMock }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/send-teams-channel-message',
  () => ({ sendTeamsChannelMessage: sendTeamsChannelMessageMock }),
);

const WORKSPACE_ID = 'workspace-1';
const CONTEXT = { workspaceId: WORKSPACE_ID };
const TENANT_ID = '83e5b92e-ece3-482c-a8db-f4ecbed7bbc3';
const CHANNEL_ID = '19:channel@thread.tacv2';
const CHANNEL_LINK = `https://teams.microsoft.com/l/channel/${encodeURIComponent(CHANNEL_ID)}/Sales?tenantId=${TENANT_ID}`;
const SERVICE_URL = 'https://smba.trafficmanager.net/fr/';
const CONVERSATION_ID = `${CHANNEL_ID};messageid=1796100000000`;

describe('teamsPostChannelMessageHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv(CHAT_ENABLED_APPLICATION_VARIABLE_KEY, 'true');
    isTenantHeldMock.mockResolvedValue(true);
    findTenantServiceUrlMock.mockResolvedValue(SERVICE_URL);
    sendTeamsChannelMessageMock.mockResolvedValue({
      id: CONVERSATION_ID,
      activityId: '1796100000000',
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should fail without looking anything up when chat is disabled', async () => {
    vi.stubEnv(CHAT_ENABLED_APPLICATION_VARIABLE_KEY, 'false');

    const result = await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('Enable chat'),
    });
    expect(isTenantHeldMock).not.toHaveBeenCalled();
    expect(sendTeamsChannelMessageMock).not.toHaveBeenCalled();
  });

  it.each([
    ['channel link', { channelLink: '  ', messageText: 'hello' }],
    ['message', { channelLink: CHANNEL_LINK, messageText: '' }],
  ])('should fail without sending when the %s is missing', async (_, input) => {
    const result = await teamsPostChannelMessageHandler(input, CONTEXT);

    expect(result).toEqual({
      success: false,
      error: 'channelLink and messageText are required.',
    });
    expect(sendTeamsChannelMessageMock).not.toHaveBeenCalled();
  });

  it('should explain how to get the link when the value is not a channel', async () => {
    const result = await teamsPostChannelMessageHandler(
      { channelLink: 'sales channel', messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('Get link to channel'),
    });
    expect(isTenantHeldMock).not.toHaveBeenCalled();
  });

  it('should refuse a channel whose tenant this workspace does not hold', async () => {
    isTenantHeldMock.mockResolvedValue(false);

    const result = await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('not connected to this workspace'),
    });
    expect(findTenantServiceUrlMock).not.toHaveBeenCalled();
    expect(sendTeamsChannelMessageMock).not.toHaveBeenCalled();
  });

  it('should post as the bot in the linked channel and return the message and conversation ids', async () => {
    const result = await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'New deal for Acme' },
      CONTEXT,
    );

    expect(isTenantHeldMock).toHaveBeenCalledExactlyOnceWith({
      tenantId: TENANT_ID,
      workspaceId: WORKSPACE_ID,
    });
    expect(findTenantServiceUrlMock).toHaveBeenCalledExactlyOnceWith({
      client: expect.anything(),
      tenantId: TENANT_ID,
    });
    expect(sendTeamsChannelMessageMock).toHaveBeenCalledExactlyOnceWith({
      serviceUrl: SERVICE_URL,
      tenantId: TENANT_ID,
      channelId: CHANNEL_ID,
      text: 'New deal for Acme',
      textFormat: 'extendedmarkdown',
    });
    expect(result).toEqual({
      success: true,
      messageId: '1796100000000',
      conversationId: CONVERSATION_ID,
    });
  });

  it('should send plain text when the caller asks for the plain format', async () => {
    await teamsPostChannelMessageHandler(
      {
        channelLink: CHANNEL_LINK,
        messageText: 'hello',
        messageFormat: 'plain',
      },
      CONTEXT,
    );

    expect(sendTeamsChannelMessageMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ textFormat: 'plain' }),
    );
  });

  it('should use the global Bot Connector when the bot has never been messaged in the tenant', async () => {
    findTenantServiceUrlMock.mockResolvedValue(undefined);

    await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'hello' },
      CONTEXT,
    );

    expect(sendTeamsChannelMessageMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ serviceUrl: TEAMS_GLOBAL_SERVICE_URL }),
    );
  });

  it('should tell the user to add the app when Teams refuses because the bot is not in the team', async () => {
    sendTeamsChannelMessageMock.mockRejectedValue(
      new TeamsConnectorRequestError({
        message: 'Bot Connector POST /v3/conversations failed: 403 Forbidden',
        status: 403,
      }),
    );

    const result = await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('Add the Twenty app to the team'),
    });
  });

  it('should return the error when anything else fails', async () => {
    isTenantHeldMock.mockRejectedValue(new Error('kv unavailable'));

    const result = await teamsPostChannelMessageHandler(
      { channelLink: CHANNEL_LINK, messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({ success: false, error: 'kv unavailable' });
    expect(sendTeamsChannelMessageMock).not.toHaveBeenCalled();
  });
});
