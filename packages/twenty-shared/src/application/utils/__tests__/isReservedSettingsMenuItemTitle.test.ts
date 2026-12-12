import { isReservedSettingsMenuItemTitle } from '@/application/utils/isReservedSettingsMenuItemTitle';

describe('isReservedSettingsMenuItemTitle', () => {
  it.each(['General', 'Overview'])('should reserve the title %s', (title) => {
    expect(isReservedSettingsMenuItemTitle(title)).toBe(true);
  });

  it('should ignore casing and surrounding whitespace', () => {
    expect(isReservedSettingsMenuItemTitle('  oVeRvIeW ')).toBe(true);
  });

  it('should allow a title that merely contains the reserved word', () => {
    expect(isReservedSettingsMenuItemTitle('General settings')).toBe(false);
  });

  it('should allow an unrelated title', () => {
    expect(isReservedSettingsMenuItemTitle('Variables')).toBe(false);
  });
});
