import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_ENABLED_APPLICATION_VARIABLE_KEY } from 'src/features/chat/constants/chat-enabled-application-variable-key';
import { teamsPostMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-message-handler';

const { findReferenceMock, findWorkspaceServiceUrlMock, sendTeamsMessageMock } =
  vi.hoisted(() => ({
    findReferenceMock: vi.fn(),
    findWorkspaceServiceUrlMock: vi.fn(),
    sendTeamsMessageMock: vi.fn(),
  }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/data/find-teams-member-conversation-reference',
  () => ({ findTeamsMemberConversationReference: findReferenceMock }),
);

vi.mock(
  'src/features/chat/logic-functions/data/find-teams-workspace-service-url',
  () => ({ findTeamsWorkspaceServiceUrl: findWorkspaceServiceUrlMock }),
);

vi.mock('src/features/chat/logic-functions/utils/send-teams-message', () => ({
  sendTeamsMessage: sendTeamsMessageMock,
}));

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea420';
const CONTEXT = { workspaceId: WORKSPACE_ID };
const WORKSPACE_MEMBER_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const CHANNEL_CONVERSATION_ID = '19:channel-thread@thread.tacv2';
const WORKSPACE_SERVICE_URL = 'https://smba.trafficmanager.net/amer';
const REFERENCE = {
  serviceUrl: 'https://smba.trafficmanager.net/amer/',
  conversationId: 'a:19:conversation-id',
};

describe('teamsPostMessageHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv(CHAT_ENABLED_APPLICATION_VARIABLE_KEY, 'true');
    findReferenceMock.mockResolvedValue(REFERENCE);
    findWorkspaceServiceUrlMock.mockResolvedValue(WORKSPACE_SERVICE_URL);
    sendTeamsMessageMock.mockResolvedValue({ id: 'activity-id' });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should fail without looking anything up when chat is disabled', async () => {
    vi.stubEnv(CHAT_ENABLED_APPLICATION_VARIABLE_KEY, 'false');

    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('Enable chat'),
    });
    expect(findReferenceMock).not.toHaveBeenCalled();
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should fail without sending when the workspace member is missing', async () => {
    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: '  ',
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result.success).toBe(false);
    expect(findReferenceMock).not.toHaveBeenCalled();
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should fail gracefully when no Teams chat can reach the member', async () => {
    findReferenceMock.mockResolvedValue(undefined);

    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('No Teams chat can reach'),
    });
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should send a branded markdown message and return the activity id', async () => {
    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(findReferenceMock).toHaveBeenCalledExactlyOnceWith({
      client: expect.anything(),
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      workspaceId: WORKSPACE_ID,
    });
    expect(sendTeamsMessageMock).toHaveBeenCalledExactlyOnceWith({
      serviceUrl: REFERENCE.serviceUrl,
      conversationId: REFERENCE.conversationId,
      text: 'hello',
      textFormat: 'extendedmarkdown',
    });
    expect(result).toEqual({ success: true, messageId: 'activity-id' });
  });

  it('should send as plain text when the caller asks for the plain format', async () => {
    await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        messageText: 'hello',
        messageFormat: 'plain',
      },
      CONTEXT,
    );

    expect(sendTeamsMessageMock).toHaveBeenCalledExactlyOnceWith({
      serviceUrl: REFERENCE.serviceUrl,
      conversationId: REFERENCE.conversationId,
      text: 'hello',
      textFormat: 'plain',
    });
  });

  it('should return a failure result when sending to Teams throws', async () => {
    sendTeamsMessageMock.mockRejectedValue(new Error('conversation not found'));

    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: 'conversation not found',
    });
  });

  it('should post to a conversation id directly using the workspace service URL', async () => {
    const result = await teamsPostMessageHandler(
      {
        conversationId: CHANNEL_CONVERSATION_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(findReferenceMock).not.toHaveBeenCalled();
    expect(findWorkspaceServiceUrlMock).toHaveBeenCalledExactlyOnceWith({
      client: expect.anything(),
      workspaceId: WORKSPACE_ID,
    });
    expect(sendTeamsMessageMock).toHaveBeenCalledExactlyOnceWith({
      serviceUrl: WORKSPACE_SERVICE_URL,
      conversationId: CHANNEL_CONVERSATION_ID,
      text: 'hello',
      textFormat: 'extendedmarkdown',
    });
    expect(result).toEqual({ success: true, messageId: 'activity-id' });
  });

  it('should fail when posting to a conversation and no workspace service URL is known', async () => {
    findWorkspaceServiceUrlMock.mockResolvedValue(undefined);

    const result = await teamsPostMessageHandler(
      {
        conversationId: CHANNEL_CONVERSATION_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('No Teams service URL'),
    });
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should fail when both a workspace member and a conversation id are given', async () => {
    const result = await teamsPostMessageHandler(
      {
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        conversationId: CHANNEL_CONVERSATION_ID,
        messageText: 'hello',
      },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('exactly one'),
    });
    expect(findReferenceMock).not.toHaveBeenCalled();
    expect(findWorkspaceServiceUrlMock).not.toHaveBeenCalled();
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should fail when neither a workspace member nor a conversation id is given', async () => {
    const result = await teamsPostMessageHandler(
      { messageText: 'hello' },
      CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: expect.stringContaining('exactly one'),
    });
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });
});
