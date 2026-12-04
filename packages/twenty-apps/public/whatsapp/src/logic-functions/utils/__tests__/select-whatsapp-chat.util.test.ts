import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type WhatsappSettings } from 'src/types/whatsapp-settings.type';

const mocks = vi.hoisted(() => ({
  store: new Map<string, Partial<WhatsappSettings>>(),
  kvSet: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: vi.fn(async (key: string) => mocks.store.get(key) ?? null),
    set: mocks.kvSet,
  },
}));

const { selectWhatsappChat } =
  await import('src/logic-functions/utils/select-whatsapp-chat.util');

const SETTINGS_KEY = 'whatsapp-settings:connected-account-id';

const ADA = { id: 'chat-0', name: 'Ada Lovelace' };

const GRACE = { id: 'chat-1', name: 'Grace Hopper' };

const LINUS = { id: 'chat-2', name: 'Linus Torvalds' };

const getSelectedChats = () => mocks.store.get(SETTINGS_KEY)?.selectedChats;

describe('selectWhatsappChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.store.clear();
    mocks.store.set(SETTINGS_KEY, {
      importPolicy: 'SELECTED',
      selectedChats: [ADA],
    });
    mocks.kvSet.mockImplementation(
      async (key: string, value: Partial<WhatsappSettings>) => {
        mocks.store.set(key, value);
      },
    );
  });

  it('adds the chat to the selected chats of a SELECTED import policy', async () => {
    await expect(
      selectWhatsappChat({
        connectedAccountId: 'connected-account-id',
        chat: GRACE,
      }),
    ).resolves.toBe(true);

    expect(getSelectedChats()).toEqual([ADA, GRACE]);
    expect(mocks.kvSet).toHaveBeenCalledTimes(1);
  });

  it('leaves the settings alone when the import policy is not SELECTED', async () => {
    mocks.store.set(SETTINGS_KEY, { importPolicy: 'ALL', selectedChats: [] });

    await expect(
      selectWhatsappChat({
        connectedAccountId: 'connected-account-id',
        chat: GRACE,
      }),
    ).resolves.toBe(false);

    expect(mocks.kvSet).not.toHaveBeenCalled();
  });

  it('reports a chat that was already selected as not added', async () => {
    await expect(
      selectWhatsappChat({
        connectedAccountId: 'connected-account-id',
        chat: ADA,
      }),
    ).resolves.toBe(false);
    expect(mocks.kvSet).not.toHaveBeenCalled();
  });

  it('adds the chat again when a concurrent write dropped it', async () => {
    mocks.kvSet.mockImplementationOnce(
      async (key: string, value: Partial<WhatsappSettings>) => {
        mocks.store.set(key, value);
        mocks.store.set(key, {
          importPolicy: 'SELECTED',
          selectedChats: [ADA, LINUS],
        });
      },
    );

    await expect(
      selectWhatsappChat({
        connectedAccountId: 'connected-account-id',
        chat: GRACE,
      }),
    ).resolves.toBe(true);

    expect(getSelectedChats()).toEqual([ADA, LINUS, GRACE]);
    expect(mocks.kvSet).toHaveBeenCalledTimes(2);
  });

  it('does not fail the already sent message when the settings cannot be written', async () => {
    mocks.kvSet.mockRejectedValue(new Error('kv unavailable'));

    await expect(
      selectWhatsappChat({
        connectedAccountId: 'connected-account-id',
        chat: GRACE,
      }),
    ).resolves.toBe(false);
  });
});
