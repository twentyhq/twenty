import { getBuiltInAccountAppConfigurationLinks } from '@/settings/app-preferences/utils/getBuiltInAccountAppConfigurationLinks';

describe('getBuiltInAccountAppConfigurationLinks', () => {
  it('links to the email sync section and the workspace blocklist', () => {
    expect(
      getBuiltInAccountAppConfigurationLinks().map(({ id, to }) => ({
        id,
        to,
      })),
    ).toEqual([
      { id: 'sync', to: '/settings/communications#emails/sync' },
      { id: 'blocklist', to: '/settings/communications/blocklist' },
    ]);
  });
});
