import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sendTeamsChannelMessage } from 'src/features/chat/logic-functions/utils/send-teams-channel-message';

const { requestTeamsConnectorJsonMock } = vi.hoisted(() => ({
  requestTeamsConnectorJsonMock: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw',
  () => ({ getTeamsConnectorAccessTokenOrThrow: async () => 'bot-token' }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/request-teams-connector-json',
  () => ({ requestTeamsConnectorJson: requestTeamsConnectorJsonMock }),
);

const SERVICE_URL = 'https://smba.trafficmanager.net/fr/';
const TENANT_ID = 'tenant-1';
const CHANNEL_ID = '19:channel@thread.tacv2';

describe('sendTeamsChannelMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestTeamsConnectorJsonMock.mockResolvedValue({
      id: `${CHANNEL_ID};messageid=1796100000000`,
      activityId: '1796100000000',
    });
  });

  it('should start a new channel post as the bot with the message as its first activity', async () => {
    await expect(
      sendTeamsChannelMessage({
        serviceUrl: SERVICE_URL,
        tenantId: TENANT_ID,
        channelId: CHANNEL_ID,
        text: '**New deal** for Acme',
      }),
    ).resolves.toEqual({
      id: `${CHANNEL_ID};messageid=1796100000000`,
      activityId: '1796100000000',
    });

    expect(requestTeamsConnectorJsonMock).toHaveBeenCalledExactlyOnceWith({
      serviceUrl: SERVICE_URL,
      path: '/v3/conversations',
      method: 'POST',
      accessToken: 'bot-token',
      body: {
        isGroup: true,
        tenantId: TENANT_ID,
        channelData: {
          channel: { id: CHANNEL_ID },
          tenant: { id: TENANT_ID },
        },
        activity: {
          type: 'message',
          textFormat: 'extendedmarkdown',
          text: '**New deal** for Acme',
        },
      },
    });
  });

  it('should send plain text when asked', async () => {
    await sendTeamsChannelMessage({
      serviceUrl: SERVICE_URL,
      tenantId: TENANT_ID,
      channelId: CHANNEL_ID,
      text: '**not bold**',
      textFormat: 'plain',
    });

    expect(requestTeamsConnectorJsonMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        body: expect.objectContaining({
          activity: {
            type: 'message',
            textFormat: 'plain',
            text: '**not bold**',
          },
        }),
      }),
    );
  });
});
