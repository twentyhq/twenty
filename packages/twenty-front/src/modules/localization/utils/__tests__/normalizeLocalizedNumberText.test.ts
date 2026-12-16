import { NumberFormat } from '@/localization/constants/NumberFormat';
import { normalizeLocalizedNumberText } from '@/localization/utils/normalizeLocalizedNumberText';

describe('normalizeLocalizedNumberText', () => {
  it.each([
    ['1500.5', NumberFormat.DOTS_AND_COMMA, '1500.5'],
    ['', NumberFormat.COMMAS_AND_DOT, ''],
    ['1,500', NumberFormat.COMMAS_AND_DOT, '1500'],
    ['-1,234,567.89', NumberFormat.COMMAS_AND_DOT, '-1234567.89'],
    ['1.500,25', NumberFormat.DOTS_AND_COMMA, '1500.25'],
    ['1.500', NumberFormat.DOTS_AND_COMMA, '1500'],
    ['1,5', NumberFormat.DOTS_AND_COMMA, '1.5'],
    ['1 500,25', NumberFormat.SPACES_AND_COMMA, '1500.25'],
    ['1\u202F500,25', NumberFormat.SPACES_AND_COMMA, '1500.25'],
    ["1'500.25", NumberFormat.APOSTROPHE_AND_DOT, '1500.25'],
    ['1\u2019500', NumberFormat.APOSTROPHE_AND_DOT, '1500'],
  ])('should normalize "%s" in %s to "%s"', (text, numberFormat, expected) => {
    expect(normalizeLocalizedNumberText({ text, numberFormat })).toBe(expected);
  });

  it.each([
    ['1,50', NumberFormat.COMMAS_AND_DOT],
    ['1,5000', NumberFormat.COMMAS_AND_DOT],
    ['1,500,25', NumberFormat.COMMAS_AND_DOT],
    ['1.500', NumberFormat.COMMAS_AND_DOT],
    ['abc', NumberFormat.COMMAS_AND_DOT],
    ['1 500', NumberFormat.COMMAS_AND_DOT],
    ['1,500\n2', NumberFormat.COMMAS_AND_DOT],
    ['--1,500', NumberFormat.COMMAS_AND_DOT],
    ['1.500,', NumberFormat.DOTS_AND_COMMA],
  ])(
    'should leave "%s" unchanged in %s when its grouping is invalid',
    (text, numberFormat) => {
      expect(normalizeLocalizedNumberText({ text, numberFormat })).toBe(text);
    },
  );

  it('should use the separators detected from the browser locale for the system format', () => {
    jest.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');

    expect(
      normalizeLocalizedNumberText({
        text: '1.500,25',
        numberFormat: NumberFormat.SYSTEM,
      }),
    ).toBe('1500.25');
  });
});
