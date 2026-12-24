import { isIconName } from '@/glyph';

describe('isIconName', () => {
  it.each(['IconBug', 'Icon123', 'IconAddressBook'])('accepts %s', (value) => {
    expect(isIconName(value)).toBe(true);
  });

  it.each(['', 'IconDoesNotExist', 'iconBug', 'Bug', ' IconBug'])(
    'rejects %p',
    (value) => {
      expect(isIconName(value)).toBe(false);
    },
  );
});
