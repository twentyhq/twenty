import { getInboxChannelRoleUniversalIdentifier } from '@/application/deterministic-identifier/get-inbox-channel-role-universal-identifier.util';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const INBOX_CHANNEL = '77777777-7777-4777-8777-777777777777';
const ROLE = '55555555-5555-4555-8555-555555555555';

describe('getInboxChannelRoleUniversalIdentifier', () => {
  it('derives a deterministic id from the role within its channel', () => {
    expect(
      getInboxChannelRoleUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION,
        inboxChannelUniversalIdentifier: INBOX_CHANNEL,
        roleUniversalIdentifier: ROLE,
      }),
    ).toBe('5e8bf4d4-d266-5ffd-8874-024b2781434e');
  });
});
