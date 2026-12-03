import { describe, expect, it } from 'vitest';

import { parseTeamsChannelReference } from 'src/features/chat/logic-functions/utils/parse-teams-channel-reference';

const CHANNEL_ID = '19:5f1c3f2a9b0d4e7f8a1b2c3d4e5f6a7b@thread.tacv2';
const TENANT_ID = '83e5b92e-ece3-482c-a8db-f4ecbed7bbc3';
const CHANNEL_LINK = `https://teams.microsoft.com/l/channel/${encodeURIComponent(CHANNEL_ID)}/Sales?groupId=1f2e3d4c-0000-4000-8000-000000000000&tenantId=${TENANT_ID}`;

describe('parseTeamsChannelReference', () => {
  it('should read the channel ID and tenant from a "Get link to channel" link', () => {
    expect(parseTeamsChannelReference(CHANNEL_LINK)).toEqual({
      channelId: CHANNEL_ID,
      tenantId: TENANT_ID,
    });
  });

  it('should accept a raw channel ID surrounded by whitespace', () => {
    expect(parseTeamsChannelReference(`  ${CHANNEL_ID}  `)).toEqual({
      channelId: CHANNEL_ID,
    });
  });

  it('should leave the tenant out when the link has none', () => {
    expect(
      parseTeamsChannelReference(
        `https://teams.microsoft.com/l/channel/${encodeURIComponent(CHANNEL_ID)}/Sales`,
      ),
    ).toEqual({ channelId: CHANNEL_ID });
  });

  it.each([
    ['plain text', 'sales channel'],
    [
      'a link to a chat',
      'https://teams.microsoft.com/l/chat/19:abc@thread.v2/0',
    ],
    [
      'a channel link without a channel ID',
      `https://teams.microsoft.com/l/channel/General?tenantId=${TENANT_ID}`,
    ],
    ['a malformed escape', 'https://teams.microsoft.com/l/channel/%E0%A4%A/x'],
    ['an empty value', '   '],
  ])('should reject %s', (_, value) => {
    expect(parseTeamsChannelReference(value)).toBeUndefined();
  });
});
