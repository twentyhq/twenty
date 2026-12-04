import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ store: new Map<string, unknown>() }));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: vi.fn(async (key: string) => mocks.store.get(key)),
    set: vi.fn(async (key: string, value: unknown) => {
      mocks.store.set(key, value);
    }),
  },
}));

const { selectWhatsappChat } =
  await import('src/logic-functions/utils/select-whatsapp-chat.util');

const SETTINGS_KEY = 'whatsapp-settings:connected-account-id';

const CHAT = { id: 'chat-1', name: 'Grace Hopper' };

describe('selectWhatsappChat', () => {
  beforeEach(() => {
    mocks.store.clear();
  });

  it('adds the chat to the selected chats of a SELECTED import policy', async () => {
    mocks.store.set(SETTINGS_KEY, {
      importPolicy: 'SELECTED',
      selectedChats: [{ id: 'chat-0', name: 'Ada Lovelace' }],
    });

    await selectWhatsappChat({
      connectedAccountId: 'connected-account-id',
      chat: CHAT,
    });

    expect(mocks.store.get(SETTINGS_KEY)).toMatchObject({
      importPolicy: 'SELECTED',
      selectedChats: [{ id: 'chat-0', name: 'Ada Lovelace' }, CHAT],
    });
  });

  it('leaves the settings alone when the import policy is not SELECTED', async () => {
    await selectWhatsappChat({
      connectedAccountId: 'connected-account-id',
      chat: CHAT,
    });

    expect(mocks.store.has(SETTINGS_KEY)).toBe(false);
  });

  it('does not select past the selected chats limit', async () => {
    const selectedChats = Array.from({ length: 200 }, (_, index) => ({
      id: `chat-${index + 2}`,
      name: `Chat ${index}`,
    }));

    mocks.store.set(SETTINGS_KEY, { importPolicy: 'SELECTED', selectedChats });

    await selectWhatsappChat({
      connectedAccountId: 'connected-account-id',
      chat: CHAT,
    });

    expect(mocks.store.get(SETTINGS_KEY)).toMatchObject({ selectedChats });
  });
});
