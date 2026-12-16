import { isLongTextFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/isLongTextFieldValue';

describe('isLongTextFieldValue', () => {
  it('should be false for empty values', () => {
    expect(isLongTextFieldValue(undefined)).toBe(false);
    expect(isLongTextFieldValue(null)).toBe(false);
    expect(isLongTextFieldValue('')).toBe(false);
  });

  it('should be false for a short single-line value', () => {
    expect(isLongTextFieldValue('Acme')).toBe(false);
    expect(isLongTextFieldValue('a'.repeat(60))).toBe(false);
  });

  it('should be true for a value longer than 60 characters', () => {
    expect(isLongTextFieldValue('a'.repeat(61))).toBe(true);
  });

  it('should be true for a short value with a line break', () => {
    expect(isLongTextFieldValue('Hi\nthere')).toBe(true);
  });
});
