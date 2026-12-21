import { describe, expect, it } from 'vitest';

import { toggleTelegramChatSelection } from 'src/front-components/utils/toggle-telegram-chat-selection.util';

const PRIYA = { id: 'chat-1', name: 'Priya Nair' };
const GRACE = { id: 'chat-2', name: 'Grace Hopper' };

describe('toggleTelegramChatSelection', () => {
  it('adds a conversation with its name', () => {
    expect(
      toggleTelegramChatSelection({ selectedChats: [PRIYA], chats: [GRACE] }),
    ).toEqual([PRIYA, GRACE]);
  });

  it('removes a conversation that was selected', () => {
    expect(
      toggleTelegramChatSelection({
        selectedChats: [PRIYA, GRACE],
        chats: [{ id: 'chat-1', name: 'Priya' }],
      }),
    ).toEqual([GRACE]);
  });
});
