import { getApplicationConnectionName } from '@/settings/applications/utils/getApplicationConnectionName';

describe('getApplicationConnectionName', () => {
  it('returns the name when the connection has one', () => {
    expect(
      getApplicationConnectionName({
        name: ' Ada Lovelace ',
        handle: '+33612345678',
      }),
    ).toBe('Ada Lovelace');
  });

  it.each([null, undefined, '', '   '])(
    'falls back to the handle when the name is %p',
    (name) => {
      expect(
        getApplicationConnectionName({ name, handle: '+33612345678' }),
      ).toBe('+33612345678');
    },
  );
});
