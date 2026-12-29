import { getKnownOAuthClientLogoUrl } from '@/application/utils/getKnownOAuthClientLogoUrl';

describe('getKnownOAuthClientLogoUrl', () => {
  it('matches the exact redirect host, not its subdomains', () => {
    expect(getKnownOAuthClientLogoUrl('https://zapier.com/callback')).toBe(
      '/images/oauth-clients/zapier.webp',
    );
    expect(
      getKnownOAuthClientLogoUrl('https://hooks.zapier.com/callback'),
    ).toBeUndefined();
  });

  it('ignores a known host behind another scheme than https', () => {
    expect(
      getKnownOAuthClientLogoUrl('vscode://claude.ai/callback'),
    ).toBeUndefined();
    expect(
      getKnownOAuthClientLogoUrl('http://claude.ai/callback'),
    ).toBeUndefined();
  });

  it('ignores hosts named after object built-ins', () => {
    expect(getKnownOAuthClientLogoUrl('https://constructor/')).toBeUndefined();
  });

  it('ignores an invalid URL', () => {
    expect(getKnownOAuthClientLogoUrl('not a url')).toBeUndefined();
  });
});
