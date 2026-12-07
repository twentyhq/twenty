import { encodeCursorData } from 'src/engine/api/common/utils/cursors.util';
import { decodeSearchCursor } from 'src/engine/core-modules/search/utils/decode-search-cursor';

describe('decodeSearchCursor', () => {
  it('decodes a search cursor', () => {
    const cursor = {
      lastRanks: { tsRankCD: 0.1, tsRank: 0.06079271 },
      lastObjectNameSingular: 'person',
      lastRecordId: '00000000-0000-4000-8000-000000000001',
    };

    expect(decodeSearchCursor(encodeCursorData(cursor))).toEqual(cursor);
  });

  it('rejects a cursor issued before object priority ranking', () => {
    const legacyCursor = encodeCursorData({
      lastRanks: { tsRankCD: 0.1, tsRank: 0.06079271 },
      lastRecordIdsPerObject: {
        person: '00000000-0000-4000-8000-000000000001',
      },
    });

    expect(() => decodeSearchCursor(legacyCursor)).toThrow('Invalid cursor');
  });
});
