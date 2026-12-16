import { parsePastedSelectOptionLabels } from '@/settings/data-model/fields/forms/select/utils/parsePastedSelectOptionLabels';

describe('parsePastedSelectOptionLabels', () => {
  it('returns one trimmed label per non-empty line', () => {
    expect(
      parsePastedSelectOptionLabels('New\r\n  Contacted \n\n   \nQualified'),
    ).toEqual(['New', 'Contacted', 'Qualified']);
  });

  it('returns a single label for text without line breaks', () => {
    expect(parsePastedSelectOptionLabels('New')).toEqual(['New']);
  });

  it('returns nothing for blank text', () => {
    expect(parsePastedSelectOptionLabels(' \n ')).toEqual([]);
  });
});
