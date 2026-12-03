import { getAccountGroupConnectionProviderLogoUrl } from '@/settings/app-preferences/utils/getAccountGroupConnectionProviderLogoUrl';

const applicationsWithPreferences = [
  { connectionProviders: [{ id: 'without-logo', logoUrl: null }] },
  {
    connectionProviders: [
      { id: 'with-logo', logoUrl: 'https://example.com/logo.svg' },
    ],
  },
];

describe('getAccountGroupConnectionProviderLogoUrl', () => {
  it('should return the logo of the connection provider the account was connected with', () => {
    expect(
      getAccountGroupConnectionProviderLogoUrl({
        group: { appAccounts: [{ connectionProviderId: 'with-logo' }] },
        applicationsWithPreferences,
      }),
    ).toBe('https://example.com/logo.svg');
  });

  it('should return null when the connection provider has no logo', () => {
    expect(
      getAccountGroupConnectionProviderLogoUrl({
        group: { appAccounts: [{ connectionProviderId: 'without-logo' }] },
        applicationsWithPreferences,
      }),
    ).toBeNull();
  });

  it('should return undefined for a group without app account', () => {
    expect(
      getAccountGroupConnectionProviderLogoUrl({
        group: { appAccounts: [] },
        applicationsWithPreferences,
      }),
    ).toBeUndefined();
  });
});
