import { describe, expect, it } from 'vitest';

import { hasTelegramHistoryToImport } from 'src/utils/has-telegram-history-to-import.util';

describe('hasTelegramHistoryToImport', () => {
  it('has none when the member picks conversations and picked none', () => {
    expect(
      hasTelegramHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [],
      }),
    ).toBe(false);
  });

  it('has the picked conversations', () => {
    expect(
      hasTelegramHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [{ id: 'chat-1', name: 'Ada Lovelace' }],
      }),
    ).toBe(true);
  });

  it.each(['ALL', 'CONTACTS_ONLY'] as const)(
    'has the most recent conversations for the %s policy',
    (importPolicy) => {
      expect(
        hasTelegramHistoryToImport({ importPolicy, selectedChats: [] }),
      ).toBe(true);
    },
  );
});
