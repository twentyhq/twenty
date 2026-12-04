import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

const mocks = vi.hoisted(() => {
  const state: { settings: Partial<LinkedinSettings> | null } = {
    settings: null,
  };

  return state;
});

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: vi.fn(async () => mocks.settings) },
}));

const { assertLinkedinChatCanBeSelectedOrThrow } =
  await import('src/logic-functions/utils/assert-linkedin-chat-can-be-selected-or-throw.util');

const FULL_SELECTION = Array.from({ length: 200 }, (_, index) => ({
  id: `chat-${index}`,
  name: `Chat ${index}`,
}));

describe('assertLinkedinChatCanBeSelectedOrThrow', () => {
  beforeEach(() => {
    mocks.settings = {
      importPolicy: 'SELECTED',
      selectedChats: FULL_SELECTION,
    };
  });

  it('refuses a new chat when the selection is full', async () => {
    await expect(
      assertLinkedinChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).rejects.toThrow('LinkedIn only imports your 200 selected conversations');
  });

  it('accepts a chat that is already selected', async () => {
    await expect(
      assertLinkedinChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: 'chat-7',
      }),
    ).resolves.toBeUndefined();
  });

  it('accepts any chat when every conversation is imported', async () => {
    mocks.settings = { importPolicy: 'ALL', selectedChats: FULL_SELECTION };

    await expect(
      assertLinkedinChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).resolves.toBeUndefined();
  });
});
