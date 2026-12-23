import { NumberFormat } from '@/localization/constants/NumberFormat';
import { getSeparatorsForNumberFormat } from '@/localization/utils/getSeparatorsForNumberFormat';
import { parseLocalizedNumberInput } from '@/object-record/record-filter/utils/parseLocalizedNumberInput';

describe('parseLocalizedNumberInput', () => {
  it.each([
    [NumberFormat.COMMAS_AND_DOT, '1,000,000.5', '1000000.5'],
    [NumberFormat.DOTS_AND_COMMA, '1.000.000,5', '1000000.5'],
    [NumberFormat.SPACES_AND_COMMA, '1\u202F000\u00A0000,5', '1000000.5'],
    [NumberFormat.SPACES_AND_COMMA, '12.5', '12.5'],
    [NumberFormat.APOSTROPHE_AND_DOT, '1’000.5', '1000.5'],
    [NumberFormat.COMMAS_AND_DOT, '-12.', '-12.'],
    [NumberFormat.COMMAS_AND_DOT, '12,5', '12.5'],
    [NumberFormat.COMMAS_AND_DOT, '0,125', '0.125'],
    [NumberFormat.COMMAS_AND_DOT, '1,234', '1234'],
    [NumberFormat.DOTS_AND_COMMA, '12.5', '12.5'],
    [NumberFormat.DOTS_AND_COMMA, '1.234', '1234'],
    [NumberFormat.DOTS_AND_COMMA, '1.234.', '1234'],
    [NumberFormat.COMMAS_AND_DOT, '1.234,56', '1234.56'],
    [NumberFormat.COMMAS_AND_DOT, '-1.234.567,8', '-1234567.8'],
    [NumberFormat.COMMAS_AND_DOT, '1.234,', '1234.'],
    [NumberFormat.DOTS_AND_COMMA, '1,234.56', '1234.56'],
    [NumberFormat.SPACES_AND_COMMA, '1.234,56', '1234.56'],
    [NumberFormat.APOSTROPHE_AND_DOT, '1.234,56', '1234.56'],
    [NumberFormat.COMMAS_AND_DOT, '', ''],
    [NumberFormat.COMMAS_AND_DOT, '12a', undefined],
    [NumberFormat.COMMAS_AND_DOT, '1.2.3', undefined],
  ])('reads %s text %j as %j', (numberFormat, text, expected) => {
    expect(
      parseLocalizedNumberInput(
        text,
        getSeparatorsForNumberFormat(numberFormat),
      ),
    ).toBe(expected);
  });
});
