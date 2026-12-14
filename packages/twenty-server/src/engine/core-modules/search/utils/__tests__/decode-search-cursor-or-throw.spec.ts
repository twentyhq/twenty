import { encodeCursorData } from 'src/engine/api/common/utils/cursors.util';
import { decodeSearchCursorOrThrow } from 'src/engine/core-modules/search/utils/decode-search-cursor-or-throw';

describe('decodeSearchCursorOrThrow', () => {
  it('decodes a search cursor', () => {
    const cursor = {
      lastRanks: { tsRankCD: 0.1, tsRank: 0.06079271 },
      lastObjectNameSingular: 'person',
      lastRecordId: '00000000-0000-4000-8000-000000000001',
    };

    expect(decodeSearchCursorOrThrow(encodeCursorData(cursor))).toEqual(cursor);
  });

  it('decodes the label identifier values of the last record', () => {
    const cursor = {
      lastRanks: { tsRankCD: 0, tsRank: 0 },
      lastObjectNameSingular: 'person',
      lastRecordId: '00000000-0000-4000-8000-000000000001',
      lastLabelIdentifierValues: ['José', null],
    };

    expect(decodeSearchCursorOrThrow(encodeCursorData(cursor))).toEqual(cursor);
  });

  it('rejects label identifier values that are not strings or null', () => {
    const cursor = encodeCursorData({
      lastRanks: { tsRankCD: 0, tsRank: 0 },
      lastObjectNameSingular: 'person',
      lastRecordId: '00000000-0000-4000-8000-000000000001',
      lastLabelIdentifierValues: [{ injected: true }],
    });

    expect(() => decodeSearchCursorOrThrow(cursor)).toThrow('Invalid cursor');
  });

  it('rejects a cursor issued before object priority ranking', () => {
    const legacyCursor = encodeCursorData({
      lastRanks: { tsRankCD: 0.1, tsRank: 0.06079271 },
      lastRecordIdsPerObject: {
        person: '00000000-0000-4000-8000-000000000001',
      },
    });

    expect(() => decodeSearchCursorOrThrow(legacyCursor)).toThrow(
      'Invalid cursor',
    );
  });
});
