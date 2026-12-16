import { describe, expect, it } from 'vitest';

import { hasInstagramHistoryToImport } from 'src/utils/has-instagram-history-to-import.util';

describe('hasInstagramHistoryToImport', () => {
  it('has none when the member picks conversations and picked none', () => {
    expect(
      hasInstagramHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [],
      }),
    ).toBe(false);
  });

  it('has the picked conversations', () => {
    expect(
      hasInstagramHistoryToImport({
        importPolicy: 'SELECTED',
        selectedChats: [{ id: 'chat-1', name: 'Ada Lovelace' }],
      }),
    ).toBe(true);
  });

  it.each(['ALL', 'CONTACTS_ONLY'] as const)(
    'has the most recent conversations for the %s policy',
    (importPolicy) => {
      expect(
        hasInstagramHistoryToImport({ importPolicy, selectedChats: [] }),
      ).toBe(true);
    },
  );
});
