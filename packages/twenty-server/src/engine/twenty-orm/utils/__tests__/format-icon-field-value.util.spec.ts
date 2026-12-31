import { formatIconFieldValue } from 'src/engine/twenty-orm/utils/format-icon-field-value.util';

describe('formatIconFieldValue', () => {
  it('should store null when no icon, emoji or image is set, so the empty filter is a null check', () => {
    expect(
      formatIconFieldValue({ iconColor: 'blue', emoji: '', files: [] }),
    ).toBeNull();
  });

  it('should store the five properties and no empty image list', () => {
    expect(
      formatIconFieldValue({
        iconName: 'IconBug',
        iconColor: 'blue',
        files: [],
      }),
    ).toEqual({
      iconName: 'IconBug',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: null,
      files: null,
    });
  });
});
