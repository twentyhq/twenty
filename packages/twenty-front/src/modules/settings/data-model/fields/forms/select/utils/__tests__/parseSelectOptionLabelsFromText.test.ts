import { parseSelectOptionLabelsFromText } from '@/settings/data-model/fields/forms/select/utils/parseSelectOptionLabelsFromText';

describe('parseSelectOptionLabelsFromText', () => {
  it('returns one trimmed label per non-empty line', () => {
    expect(
      parseSelectOptionLabelsFromText('New\r\n  Contacted \n\n   \nQualified'),
    ).toEqual(['New', 'Contacted', 'Qualified']);
  });

  it('returns a single label for text without line breaks', () => {
    expect(parseSelectOptionLabelsFromText('New')).toEqual(['New']);
  });

  it('returns nothing for blank text', () => {
    expect(parseSelectOptionLabelsFromText(' \n ')).toEqual([]);
  });
});
