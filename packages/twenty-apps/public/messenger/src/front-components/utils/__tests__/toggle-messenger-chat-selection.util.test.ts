import { describe, expect, it } from 'vitest';

import { toggleMessengerChatSelection } from 'src/front-components/utils/toggle-messenger-chat-selection.util';

const PRIYA = { id: 'chat-1', name: 'Priya Nair' };
const GRACE = { id: 'chat-2', name: 'Grace Hopper' };

describe('toggleMessengerChatSelection', () => {
  it('adds a conversation with its name', () => {
    expect(
      toggleMessengerChatSelection({ selectedChats: [PRIYA], chats: [GRACE] }),
    ).toEqual([PRIYA, GRACE]);
  });

  it('removes a conversation that was selected', () => {
    expect(
      toggleMessengerChatSelection({
        selectedChats: [PRIYA, GRACE],
        chats: [{ id: 'chat-1', name: 'Priya' }],
      }),
    ).toEqual([GRACE]);
  });
});
