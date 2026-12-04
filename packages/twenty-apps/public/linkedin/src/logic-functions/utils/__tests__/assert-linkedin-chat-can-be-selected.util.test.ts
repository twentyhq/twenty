import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ settings: null as unknown }));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: vi.fn(async () => mocks.settings) },
}));

const { assertLinkedinChatCanBeSelected } =
  await import('src/logic-functions/utils/assert-linkedin-chat-can-be-selected.util');

const FULL_SELECTION = Array.from({ length: 200 }, (_, index) => ({
  id: `chat-${index}`,
  name: `Chat ${index}`,
}));

describe('assertLinkedinChatCanBeSelected', () => {
  beforeEach(() => {
    mocks.settings = {
      importPolicy: 'SELECTED',
      selectedChats: FULL_SELECTION,
    };
  });

  it('refuses a new chat when the selection is full', async () => {
    await expect(
      assertLinkedinChatCanBeSelected({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).rejects.toThrow('LinkedIn only imports your 200 selected conversations');
  });

  it('accepts a chat that is already selected', async () => {
    await expect(
      assertLinkedinChatCanBeSelected({
        connectedAccountId: 'connected-account-id',
        existingChatId: 'chat-7',
      }),
    ).resolves.toBeUndefined();
  });

  it('accepts any chat when every conversation is imported', async () => {
    mocks.settings = { importPolicy: 'ALL', selectedChats: FULL_SELECTION };

    await expect(
      assertLinkedinChatCanBeSelected({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).resolves.toBeUndefined();
  });
});
