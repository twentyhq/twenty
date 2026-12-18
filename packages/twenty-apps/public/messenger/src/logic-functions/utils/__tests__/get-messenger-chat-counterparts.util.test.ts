import { describe, expect, it } from 'vitest';

import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';

const GRACE = {
  id: '33622222222@s.messenger.net',
  display_name: 'Grace Hopper',
};
const ADA = { id: '33633333333@s.messenger.net', display_name: 'Ada Lovelace' };
const ME = { id: '33611111111@s.messenger.net', display_name: 'Me' };

describe('getMessengerChatCounterparts', () => {
  it('returns the other user of a one-to-one chat', () => {
    expect(
      getMessengerChatCounterparts({
        id: 'chat-1',
        name: 'Grace Hopper',
        is_group: false,
        is_1to1: true,
        user: GRACE,
      }),
    ).toEqual([GRACE]);
  });

  it('returns the group participants other than the account owner', () => {
    expect(
      getMessengerChatCounterparts({
        id: 'chat-2',
        name: 'Pioneers',
        is_group: true,
        is_1to1: false,
        participants: [
          { is_self: true, user: ME },
          { is_self: false, user: GRACE },
          { is_self: false, user: ADA },
        ],
      }),
    ).toEqual([GRACE, ADA]);
  });
});
