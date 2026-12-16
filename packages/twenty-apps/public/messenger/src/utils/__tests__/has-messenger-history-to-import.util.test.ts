import { describe, expect, it } from 'vitest';

import { hasMessengerHistoryToImport } from 'src/utils/has-messenger-history-to-import.util';

describe('hasMessengerHistoryToImport', () => {
  it('has none when the member picks conversations and picked none', () => {
    expect(
      hasMessengerHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [],
      }),
    ).toBe(false);
  });

  it('has the picked conversations', () => {
    expect(
      hasMessengerHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [{ id: 'chat-1', name: 'Ada Lovelace' }],
      }),
    ).toBe(true);
  });

  it.each(['ALL', 'CONTACTS_ONLY'] as const)(
    'has the most recent conversations for the %s policy',
    (importPolicy) => {
      expect(
        hasMessengerHistoryToImport({ importPolicy, selectedChats: [] }),
      ).toBe(true);
    },
  );
});
