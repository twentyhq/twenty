import { beforeEach, describe, expect, it, vi } from 'vitest';

import { teamsPostMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-message-handler';

const { findReferenceMock, sendTeamsMessageMock } = vi.hoisted(() => ({
  findReferenceMock: vi.fn(),
  sendTeamsMessageMock: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/data/find-teams-member-conversation-reference',
  () => ({ findTeamsMemberConversationReference: findReferenceMock }),
);

vi.mock('src/features/chat/logic-functions/utils/send-teams-message', () => ({
  sendTeamsMessage: sendTeamsMessageMock,
}));

const WORKSPACE_MEMBER_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const REFERENCE = {
  serviceUrl: 'https://smba.trafficmanager.net/amer/',
  conversationId: 'a:19:conversation-id',
};

describe('teamsPostMessageHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findReferenceMock.mockResolvedValue(REFERENCE);
    sendTeamsMessageMock.mockResolvedValue({ id: 'activity-id' });
  });

  it('should fail without sending when the workspace member is missing', async () => {
    const result = await teamsPostMessageHandler({
      workspaceMemberId: '  ',
      messageText: 'hello',
    });

    expect(result.success).toBe(false);
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
    expect(findReferenceMock).not.toHaveBeenCalled();
  });

  it('should fail without sending when the message text is empty', async () => {
    const result = await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: '',
    });

    expect(result.success).toBe(false);
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should fail gracefully when the member has no Teams conversation on file', async () => {
    findReferenceMock.mockResolvedValue(undefined);

    const result = await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: 'hello',
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('No Teams conversation');
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should send a branded markdown message and return the activity id', async () => {
    const result = await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: 'hello',
    });

    expect(sendTeamsMessageMock).toHaveBeenCalledWith({
      serviceUrl: REFERENCE.serviceUrl,
      conversationId: REFERENCE.conversationId,
      text: 'hello',
      textFormat: 'extendedmarkdown',
    });
    expect(result).toEqual({ success: true, messageId: 'activity-id' });
  });

  it('should send as plain text when the caller asks for the plain format', async () => {
    await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: 'hello',
      messageFormat: 'plain',
    });

    expect(sendTeamsMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ textFormat: 'plain' }),
    );
  });

  it('should return a failure result when the lookup throws', async () => {
    findReferenceMock.mockRejectedValue(new Error('query failed'));

    const result = await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: 'hello',
    });

    expect(result).toEqual({ success: false, error: 'query failed' });
    expect(sendTeamsMessageMock).not.toHaveBeenCalled();
  });

  it('should return a failure result when sending to Teams throws', async () => {
    sendTeamsMessageMock.mockRejectedValue(new Error('conversation not found'));

    const result = await teamsPostMessageHandler({
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      messageText: 'hello',
    });

    expect(result).toEqual({
      success: false,
      error: 'conversation not found',
    });
  });
});
