import { ApplicationHealthStatus } from '~/generated-metadata/graphql';
import { getApplicationHealthBanner } from '@/settings/applications/utils/getApplicationHealthBanner';

const FALLBACK_LOCATION = '/settings/applications/app-id#variables';

// Assembled rather than written out, since oxlint rejects a script url literal.
const SCRIPT_URL = ['java', 'script:alert(1)'].join('');

const buildResult = (
  overrides: Partial<{
    status: ApplicationHealthStatus;
    title: string | null;
    description: string | null;
    action: { label: string; location?: string | null } | null;
  }> = {},
) => {
  const { action = null, ...rest } = overrides;

  return {
    __typename: 'ApplicationHealthCheckResult' as const,
    status: ApplicationHealthStatus.ERROR,
    title: 'Your key was revoked',
    description: null,
    ...rest,
    action:
      action === null
        ? null
        : {
            __typename: 'ApplicationHealthCheckAction' as const,
            location: null,
            ...action,
          },
  };
};

describe('getApplicationHealthBanner', () => {
  it('should return nothing when there is no result', () => {
    expect(
      getApplicationHealthBanner({
        healthCheckResult: null,
        canAccessAppPreferences: true,
      }),
    ).toBeUndefined();
  });

  it('should return nothing when the result carries no title', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({ title: null }),
      }),
    ).toBeUndefined();
  });

  it('should carry the description when the app reports one', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({
          description: 'Generate a new one from the provider dashboard.',
        }),
      })?.description,
    ).toBe('Generate a new one from the provider dashboard.');
  });

  it('should leave the description out when the app reports none', () => {
    expect(
      getApplicationHealthBanner({
        healthCheckResult: buildResult(),
        canAccessAppPreferences: true,
      }),
    ).not.toHaveProperty('description');
  });

  it('should send the action to the location reported by the app', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({
          action: { label: 'Add credits', location: '/settings/billing' },
        }),
      })?.action,
    ).toEqual({ label: 'Add credits', to: '/settings/billing' });
  });

  it('should keep the hash the app reported so it can point at a tab', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({
          action: {
            label: 'Reconnect',
            location: '/settings/applications/app-id#variables',
          },
        }),
      })?.action?.to,
    ).toBe('/settings/applications/app-id#variables');
  });

  it('should keep a hash-only location, which moves to a tab on the current page', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({
          action: { label: 'Configure', location: '#variables' },
        }),
        fallbackLocation: FALLBACK_LOCATION,
      })?.action,
    ).toEqual({ label: 'Configure', to: '#variables' });
  });

  it("should fall back to the app's configuration tab when it reports no location", () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({ action: { label: 'Configure' } }),
        fallbackLocation: FALLBACK_LOCATION,
      })?.action,
    ).toEqual({ label: 'Configure', to: FALLBACK_LOCATION });
  });

  it.each([
    ['an absolute url', 'https://evil.example.com'],
    ['a protocol-relative url', '//evil.example.com'],
    ['a script url', SCRIPT_URL],
    ['a relative path', 'settings/billing'],
  ])('should drop the action when the location is %s', (_label, location) => {
    const banner = getApplicationHealthBanner({
      canAccessAppPreferences: true,
      healthCheckResult: buildResult({
        action: { label: 'Reconnect', location },
      }),
      fallbackLocation: FALLBACK_LOCATION,
    });

    expect(banner?.title).toBe('Your key was revoked');
    expect(banner?.action).toBeUndefined();
  });

  it('should drop the action when there is no location and no fallback', () => {
    expect(
      getApplicationHealthBanner({
        canAccessAppPreferences: true,
        healthCheckResult: buildResult({ action: { label: 'Configure' } }),
      })?.action,
    ).toBeUndefined();
  });

  it('should drop an app preferences action for a member who cannot open them', () => {
    const banner = getApplicationHealthBanner({
      healthCheckResult: buildResult({
        status: ApplicationHealthStatus.INFO,
        action: {
          label: 'Open app preferences',
          location: '/settings/app-preferences/app-id',
        },
      }),
      canAccessAppPreferences: false,
    });

    expect(banner?.title).toBe('Your key was revoked');
    expect(banner?.action).toBeUndefined();
  });

  it('should keep an app preferences action for a member who can open them', () => {
    expect(
      getApplicationHealthBanner({
        healthCheckResult: buildResult({
          action: {
            label: 'Open app preferences',
            location: '/settings/app-preferences/app-id',
          },
        }),
        canAccessAppPreferences: true,
      })?.action,
    ).toEqual({
      label: 'Open app preferences',
      to: '/settings/app-preferences/app-id',
    });
  });

  it('should keep other actions for a member who cannot open app preferences', () => {
    expect(
      getApplicationHealthBanner({
        healthCheckResult: buildResult({
          action: { label: 'Add credits', location: '/settings/billing' },
        }),
        canAccessAppPreferences: false,
      })?.action,
    ).toEqual({ label: 'Add credits', to: '/settings/billing' });
  });

  it('should keep the product fallback into app preferences for a member who cannot open them', () => {
    expect(
      getApplicationHealthBanner({
        healthCheckResult: buildResult({ action: { label: 'Fix it' } }),
        fallbackLocation: '/settings/app-preferences/app-id#general',
        canAccessAppPreferences: false,
      })?.action,
    ).toEqual({
      label: 'Fix it',
      to: '/settings/app-preferences/app-id#general',
    });
  });
});
