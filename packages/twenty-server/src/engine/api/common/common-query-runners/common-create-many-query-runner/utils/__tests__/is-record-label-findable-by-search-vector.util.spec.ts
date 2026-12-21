import { isRecordLabelFindableBySearchVector } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/is-record-label-findable-by-search-vector.util';

describe('isRecordLabelFindableBySearchVector', () => {
  it.each([
    ['a plain name', 'acme tools'],
    ['a one-letter name', 'x'],
    ['a name made of digits', '42'],
    ['a name made of common words', 'the of and'],
    ['a name with common punctuation', "o'reilly & sons, inc. (uk-east)"],
  ])('trusts the search vector for %s', (_case, label) => {
    expect(isRecordLabelFindableBySearchVector(label)).toBe(true);
  });

  it.each([
    ['an accented name', 'société générale'],
    ['a Cyrillic name', 'ооо ромашка'],
    ['a Chinese name', '北京科技'],
    ['a name starting with punctuation', '.. acme'],
    ['a name with a slash', 'acme/tools'],
    ['a name with a tilde', 'acme ~tools'],
    ['a name with angle brackets', 'acme <b>'],
    ['a name with a semicolon', 'acme &amp; co'],
    ['a name with a plus sign', 'c++ works'],
    ['a name longer than 255 characters', 'a'.repeat(256)],
    ['an empty name', ''],
  ])('does not trust the search vector for %s', (_case, label) => {
    expect(isRecordLabelFindableBySearchVector(label)).toBe(false);
  });
});
