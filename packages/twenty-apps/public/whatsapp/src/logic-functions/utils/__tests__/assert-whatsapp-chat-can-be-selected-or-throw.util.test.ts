import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type WhatsappSettings } from 'src/types/whatsapp-settings.type';

const mocks = vi.hoisted(() => {
  const state: { settings: Partial<WhatsappSettings> | null } = {
    settings: null,
  };

  return state;
});

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: vi.fn(async () => mocks.settings) },
}));

const { assertWhatsappChatCanBeSelectedOrThrow } =
  await import('src/logic-functions/utils/assert-whatsapp-chat-can-be-selected-or-throw.util');

const FULL_SELECTION = Array.from({ length: 200 }, (_, index) => ({
  id: `chat-${index}`,
  name: `Chat ${index}`,
}));

describe('assertWhatsappChatCanBeSelectedOrThrow', () => {
  beforeEach(() => {
    mocks.settings = {
      importPolicy: 'SELECTED',
      selectedChats: FULL_SELECTION,
    };
  });

  it('refuses a new chat when the selection is full', async () => {
    await expect(
      assertWhatsappChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).rejects.toThrow('WhatsApp only imports your 200 selected conversations');
  });

  it('accepts a chat that is already selected', async () => {
    await expect(
      assertWhatsappChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: 'chat-7',
      }),
    ).resolves.toBeUndefined();
  });

  it('accepts any chat when every conversation is imported', async () => {
    mocks.settings = { importPolicy: 'ALL', selectedChats: FULL_SELECTION };

    await expect(
      assertWhatsappChatCanBeSelectedOrThrow({
        connectedAccountId: 'connected-account-id',
        existingChatId: null,
      }),
    ).resolves.toBeUndefined();
  });
});
