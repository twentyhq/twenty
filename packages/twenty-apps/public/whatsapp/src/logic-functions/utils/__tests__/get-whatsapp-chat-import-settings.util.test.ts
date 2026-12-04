import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ store: new Map<string, unknown>() }));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: vi.fn(async (key: string) => mocks.store.get(key) ?? null) },
}));

const { getWhatsappChatImportSettings } =
  await import('src/logic-functions/utils/get-whatsapp-chat-import-settings.util');

const SETTINGS_KEY = 'whatsapp-settings:connected-account-id';

const STARTED_CHAT_KEY = 'whatsapp-started-chat:connected-account-id:chat-1';

const SELECTED_CHATS = Array.from({ length: 200 }, (_, index) => ({
  id: `chat-${index + 2}`,
  name: `Chat ${index}`,
}));

describe('getWhatsappChatImportSettings', () => {
  beforeEach(() => {
    mocks.store.clear();
    mocks.store.set(SETTINGS_KEY, {
      importPolicy: 'SELECTED',
      selectedChats: SELECTED_CHATS,
    });
  });

  it('counts a chat started from Twenty as selected, past the selection limit', async () => {
    mocks.store.set(STARTED_CHAT_KEY, true);

    const settings = await getWhatsappChatImportSettings({
      connectedAccountId: 'connected-account-id',
      chatId: 'chat-1',
    });

    expect(settings.selectedChats).toEqual([
      ...SELECTED_CHATS,
      { id: 'chat-1', name: '' },
    ]);
  });

  it('leaves a chat that was not started from Twenty unselected', async () => {
    const settings = await getWhatsappChatImportSettings({
      connectedAccountId: 'connected-account-id',
      chatId: 'chat-1',
    });

    expect(settings.selectedChats).toEqual(SELECTED_CHATS);
  });
});
