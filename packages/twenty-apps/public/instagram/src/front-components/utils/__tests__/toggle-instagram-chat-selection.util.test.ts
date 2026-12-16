import { describe, expect, it } from 'vitest';

import { toggleInstagramChatSelection } from 'src/front-components/utils/toggle-instagram-chat-selection.util';

const PRIYA = { id: 'chat-1', name: 'Priya Nair' };
const GRACE = { id: 'chat-2', name: 'Grace Hopper' };

describe('toggleInstagramChatSelection', () => {
  it('adds a conversation with its name', () => {
    expect(
      toggleInstagramChatSelection({ selectedChats: [PRIYA], chats: [GRACE] }),
    ).toEqual([PRIYA, GRACE]);
  });

  it('removes a conversation that was selected', () => {
    expect(
      toggleInstagramChatSelection({
        selectedChats: [PRIYA, GRACE],
        chats: [{ id: 'chat-1', name: 'Priya' }],
      }),
    ).toEqual([GRACE]);
  });
});
