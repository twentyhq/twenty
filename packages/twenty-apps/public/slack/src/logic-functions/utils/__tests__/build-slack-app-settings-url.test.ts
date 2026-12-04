import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildSlackAppSettingsUrl } from 'src/logic-functions/utils/build-slack-app-settings-url';

describe('buildSlackAppSettingsUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should point to the installed application page of the workspace', () => {
    vi.stubEnv('APPLICATION_ID', 'application-1');

    expect(
      buildSlackAppSettingsUrl({ workspaceBaseUrl: 'https://acme.twenty.com' }),
    ).toBe('https://acme.twenty.com/settings/applications/application-1');
  });

  it('should return nothing when the workspace URL is unknown', () => {
    vi.stubEnv('APPLICATION_ID', 'application-1');

    expect(
      buildSlackAppSettingsUrl({ workspaceBaseUrl: undefined }),
    ).toBeUndefined();
  });

  it('should return nothing when the application id is not provided', () => {
    vi.stubEnv('APPLICATION_ID', '');

    expect(
      buildSlackAppSettingsUrl({ workspaceBaseUrl: 'https://acme.twenty.com' }),
    ).toBeUndefined();
  });
});
