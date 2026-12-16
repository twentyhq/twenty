import { describe, expect, it } from 'vitest';

import { buildSlackAppSettingsUrl } from 'src/logic-functions/utils/build-slack-app-settings-url';

describe('buildSlackAppSettingsUrl', () => {
  it('should point to the Settings tab of the installed application page', () => {
    expect(
      buildSlackAppSettingsUrl({
        workspaceBaseUrl: 'https://acme.twenty.com',
        applicationId: 'application-1',
      }),
    ).toBe(
      'https://acme.twenty.com/settings/applications/application-1#settings',
    );
  });

  it('should return nothing when the workspace URL is unknown', () => {
    expect(
      buildSlackAppSettingsUrl({
        workspaceBaseUrl: undefined,
        applicationId: 'application-1',
      }),
    ).toBeUndefined();
  });

  it('should return nothing when the application id is not provided', () => {
    expect(
      buildSlackAppSettingsUrl({
        workspaceBaseUrl: 'https://acme.twenty.com',
        applicationId: '',
      }),
    ).toBeUndefined();
  });
});
