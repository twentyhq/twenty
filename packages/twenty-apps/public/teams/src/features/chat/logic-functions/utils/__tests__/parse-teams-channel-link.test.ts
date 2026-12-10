import { describe, expect, it } from 'vitest';

import { parseTeamsChannelLink } from 'src/features/chat/logic-functions/utils/parse-teams-channel-link';

const CHANNEL_ID = '19:5f1c3f2a9b0d4e7f8a1b2c3d4e5f6a7b@thread.tacv2';
const LEGACY_CHANNEL_ID = '19:5f1c3f2a9b0d4e7f8a1b2c3d4e5f6a7b@thread.skype';
const ENCODED_CHANNEL_ID = encodeURIComponent(CHANNEL_ID);
const TENANT_ID = '83e5b92e-ece3-482c-a8db-f4ecbed7bbc3';

const buildChannelLink = (channelId: string) =>
  `https://teams.microsoft.com/l/channel/${encodeURIComponent(channelId)}/Sales?groupId=1f2e3d4c-0000-4000-8000-000000000000&tenantId=${TENANT_ID}`;

describe('parseTeamsChannelLink', () => {
  it.each([
    ['a channel', CHANNEL_ID],
    ['a legacy channel', LEGACY_CHANNEL_ID],
  ])(
    'should read the channel ID and tenant from the "Get link to channel" link of %s',
    (_, channelId) => {
      expect(parseTeamsChannelLink(buildChannelLink(channelId))).toEqual({
        channelId,
        tenantId: TENANT_ID,
      });
    },
  );

  it.each([
    ['plain text', 'sales channel'],
    ['a raw channel ID', CHANNEL_ID],
    [
      'a link to a chat',
      `https://teams.microsoft.com/l/chat/19:abc@thread.v2/0?tenantId=${TENANT_ID}`,
    ],
    [
      'a channel link to a group chat ID',
      `https://teams.microsoft.com/l/channel/19:abc@thread.v2/Sales?tenantId=${TENANT_ID}`,
    ],
    [
      'a channel link without a channel ID',
      `https://teams.microsoft.com/l/channel/General?tenantId=${TENANT_ID}`,
    ],
    [
      'a channel link without a tenant',
      `https://teams.microsoft.com/l/channel/${ENCODED_CHANNEL_ID}/Sales`,
    ],
    [
      'a malformed escape',
      `https://teams.microsoft.com/l/channel/%E0%A4%A/x?tenantId=${TENANT_ID}`,
    ],
  ])('should reject %s', (_, value) => {
    expect(parseTeamsChannelLink(value)).toBeUndefined();
  });
});
