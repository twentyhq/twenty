import { listItemsWithinLength } from 'src/engine/core-modules/tool/tools/output-navigation-tool/utils/list-items-within-length.util';

describe('listItemsWithinLength', () => {
  it('keeps every item when the joined list fits', () => {
    expect(
      listItemsWithinLength({
        items: ['a', 'b', 'c'],
        separator: ', ',
        maxLength: 7,
      }),
    ).toEqual(['a', 'b', 'c']);
  });

  it('stops at the first item that would overflow, even if a later one fits', () => {
    expect(
      listItemsWithinLength({
        items: ['aaaa', 'bbbbbbbb', 'c'],
        separator: ', ',
        maxLength: 10,
      }),
    ).toEqual(['aaaa']);
  });

  it('always keeps the first item', () => {
    expect(
      listItemsWithinLength({
        items: ['a'.repeat(20), 'b'],
        separator: ', ',
        maxLength: 10,
      }),
    ).toEqual(['a'.repeat(20)]);
  });
});
