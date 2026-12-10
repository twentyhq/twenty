import { isAllowedOAuthRedirectUrl } from '@/applications/utils/isAllowedOAuthRedirectUrl';

describe('isAllowedOAuthRedirectUrl', () => {
  it('allows http, https and desktop app schemes', () => {
    expect(isAllowedOAuthRedirectUrl('https://example.com/callback')).toBe(
      true,
    );
    expect(isAllowedOAuthRedirectUrl('http://localhost:3000/callback')).toBe(
      true,
    );
    expect(
      isAllowedOAuthRedirectUrl('cursor://anysphere.cursor-mcp/oauth/callback'),
    ).toBe(true);
  });

  it('refuses script-capable and unknown schemes', () => {
    // oxlint-disable-next-line no-script-url
    const scriptUrl = 'javascript://localhost/%0aalert(1)//';

    expect(isAllowedOAuthRedirectUrl(scriptUrl)).toBe(false);
    expect(isAllowedOAuthRedirectUrl('data://localhost/x')).toBe(false);
    expect(isAllowedOAuthRedirectUrl('evilapp://callback')).toBe(false);
    expect(isAllowedOAuthRedirectUrl('not-a-url')).toBe(false);
  });
});
