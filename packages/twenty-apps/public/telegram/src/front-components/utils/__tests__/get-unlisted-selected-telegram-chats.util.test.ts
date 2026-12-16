import { describe, expect, it } from 'vitest';

import { getUnlistedSelectedTelegramChats } from 'src/front-components/utils/get-unlisted-selected-telegram-chats.util';

const RECENT = { id: 'recent', name: 'Priya Nair' };
const TOO_OLD = { id: 'too-old', name: 'Grace Hopper' };
const DELETED = { id: 'deleted', name: 'Q4 hiring' };

describe('getUnlistedSelectedTelegramChats', () => {
  it('keeps, with their name, the selected conversations that are in none of the listed ones', () => {
    expect(
      getUnlistedSelectedTelegramChats({
        selectedChats: [RECENT, TOO_OLD, DELETED],
        listedChatIds: ['recent', 'other'],
      }),
    ).toEqual([TOO_OLD, DELETED]);
  });

  it('returns nothing when every selected conversation is listed', () => {
    expect(
      getUnlistedSelectedTelegramChats({
        selectedChats: [RECENT],
        listedChatIds: ['recent'],
      }),
    ).toEqual([]);
  });
});
