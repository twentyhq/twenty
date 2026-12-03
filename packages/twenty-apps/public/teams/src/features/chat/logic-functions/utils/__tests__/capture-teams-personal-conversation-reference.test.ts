import { beforeEach, describe, expect, it, vi } from 'vitest';

import { captureTeamsPersonalConversationReference } from 'src/features/chat/logic-functions/utils/capture-teams-personal-conversation-reference';

const { findTeamsUserLinkMock, updateTeamsUserLinkMock } = vi.hoisted(() => ({
  findTeamsUserLinkMock: vi.fn(),
  updateTeamsUserLinkMock: vi.fn(),
}));

vi.mock('src/features/chat/logic-functions/data/find-teams-user-link', () => ({
  findTeamsUserLink: findTeamsUserLinkMock,
}));

vi.mock(
  'src/features/chat/logic-functions/data/update-teams-user-link',
  () => ({ updateTeamsUserLink: updateTeamsUserLinkMock }),
);

const CLIENT = {} as never;
const TENANT_ID = 'tenant-1';
const AAD_OBJECT_ID = 'aad-1';
const CONVERSATION_ID = 'a:personal-conversation';
const SERVICE_URL = 'https://smba.trafficmanager.net/amer/';
const NORMALIZED_SERVICE_URL = 'https://smba.trafficmanager.net/amer';

const capture = (
  overrides: Partial<
    Parameters<typeof captureTeamsPersonalConversationReference>[0]
  > = {},
) =>
  captureTeamsPersonalConversationReference({
    client: CLIENT,
    teamsTenantId: TENANT_ID,
    teamsUserAadObjectId: AAD_OBJECT_ID,
    conversationType: 'personal',
    serviceUrl: SERVICE_URL,
    conversationId: CONVERSATION_ID,
    ...overrides,
  });

describe('captureTeamsPersonalConversationReference', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findTeamsUserLinkMock.mockResolvedValue({
      id: 'link-1',
      personalServiceUrl: undefined,
      personalConversationId: undefined,
    });
    updateTeamsUserLinkMock.mockResolvedValue(undefined);
  });

  it('should store the normalized reference on the existing link for a personal conversation', async () => {
    await capture();

    expect(updateTeamsUserLinkMock).toHaveBeenCalledExactlyOnceWith({
      client: CLIENT,
      id: 'link-1',
      personalServiceUrl: NORMALIZED_SERVICE_URL,
      personalConversationId: CONVERSATION_ID,
    });
  });

  it('should not store a channel conversation as the personal reference', async () => {
    await capture({ conversationType: 'channel' });

    expect(findTeamsUserLinkMock).not.toHaveBeenCalled();
    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should not store a group chat conversation as the personal reference', async () => {
    await capture({ conversationType: 'groupChat' });

    expect(findTeamsUserLinkMock).not.toHaveBeenCalled();
    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should not assume a conversation without a type is personal', async () => {
    await capture({ conversationType: undefined });

    expect(findTeamsUserLinkMock).not.toHaveBeenCalled();
    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should do nothing when the sender has no Entra object id', async () => {
    await capture({ teamsUserAadObjectId: undefined });

    expect(findTeamsUserLinkMock).not.toHaveBeenCalled();
    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it.each([
    ['teamsTenantId', { teamsTenantId: '' }],
    ['serviceUrl', { serviceUrl: '' }],
    ['conversationId', { conversationId: '' }],
  ])('should do nothing when %s is empty', async (_field, overrides) => {
    await capture(overrides);

    expect(findTeamsUserLinkMock).not.toHaveBeenCalled();
    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should do nothing when no link exists yet for the sender', async () => {
    findTeamsUserLinkMock.mockResolvedValue(undefined);

    await capture();

    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should not write when the stored reference already matches', async () => {
    findTeamsUserLinkMock.mockResolvedValue({
      id: 'link-1',
      personalServiceUrl: NORMALIZED_SERVICE_URL,
      personalConversationId: CONVERSATION_ID,
    });

    await capture();

    expect(updateTeamsUserLinkMock).not.toHaveBeenCalled();
  });
});
