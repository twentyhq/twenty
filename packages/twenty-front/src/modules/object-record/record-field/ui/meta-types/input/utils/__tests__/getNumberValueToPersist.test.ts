import { NumberFormat } from '@/localization/constants/NumberFormat';
import { getNumberValueToPersist } from '@/object-record/record-field/ui/meta-types/input/utils/getNumberValueToPersist';

describe('getNumberValueToPersist', () => {
  it('should persist a percentage that still has the percent sign', () => {
    expect(
      getNumberValueToPersist({
        newValue: '50%',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: 0.5 });
  });

  it('should persist a percentage typed without the percent sign', () => {
    expect(
      getNumberValueToPersist({
        newValue: '50',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: 0.5 });
  });

  it('should persist a decimal percentage without float noise', () => {
    expect(
      getNumberValueToPersist({
        newValue: '33.3',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: 0.333 });
  });

  it('should persist an empty percentage as null', () => {
    expect(
      getNumberValueToPersist({
        newValue: '',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: null });
  });

  it('should not persist a percentage that is not numeric', () => {
    expect(
      getNumberValueToPersist({
        newValue: 'abc%',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: false });
  });

  it('should not persist a percentage with a percent sign that is not a trailing suffix', () => {
    expect(
      getNumberValueToPersist({
        newValue: '5%0',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: false });
  });

  it('should not persist a percentage with more than one trailing percent sign', () => {
    expect(
      getNumberValueToPersist({
        newValue: '50%%',
        numberType: 'percentage',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: false });
  });

  it('should persist a plain number', () => {
    expect(
      getNumberValueToPersist({
        newValue: '50',
        numberType: 'number',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: 50 });
  });

  it('should not persist a percent sign on a plain number field', () => {
    expect(
      getNumberValueToPersist({
        newValue: '50%',
        numberType: 'number',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: false });
  });

  it('should persist a number typed with thousands separators', () => {
    expect(
      getNumberValueToPersist({
        newValue: '1,500',
        numberType: 'number',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toEqual({ success: true, value: 1500 });
  });

  it('should persist a percentage typed with a localized decimal separator', () => {
    expect(
      getNumberValueToPersist({
        newValue: '12,5%',
        numberType: 'percentage',
        numberFormat: NumberFormat.DOTS_AND_COMMA,
      }),
    ).toEqual({ success: true, value: 0.125 });
  });
});
