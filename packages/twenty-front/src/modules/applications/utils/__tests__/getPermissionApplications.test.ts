import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const INSTALLED_APPLICATION = {
  description: null,
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

describe('getPermissionApplications', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('lists installed apps by name, without Twenty itself', () => {
    expect(
      getPermissionApplications({
        workspaceCustomApplication: { id: 'custom-id' },
        installedApplications: [
          {
            ...INSTALLED_APPLICATION,
            id: 'standard-id',
            name: 'Standard',
            universalIdentifier:
              TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          },
          {
            ...INSTALLED_APPLICATION,
            id: 'linkedin-id',
            name: 'LinkedIn',
            universalIdentifier: 'linkedin',
          },
          {
            ...INSTALLED_APPLICATION,
            id: 'custom-id',
            name: 'My workspace app',
            universalIdentifier: 'workspace-custom',
          },
          {
            ...INSTALLED_APPLICATION,
            id: 'exa-id',
            name: 'Exa',
            universalIdentifier: 'exa',
          },
        ],
      }),
    ).toEqual([
      {
        id: 'custom-id',
        universalIdentifier: 'workspace-custom',
        name: 'Custom',
        kind: 'workspaceCustom',
      },
      {
        id: 'exa-id',
        universalIdentifier: 'exa',
        name: 'Exa',
        kind: 'installed',
      },
      {
        id: 'linkedin-id',
        universalIdentifier: 'linkedin',
        name: 'LinkedIn',
        kind: 'installed',
      },
    ]);
  });

  it('lists nothing before the workspace is loaded', () => {
    expect(getPermissionApplications(null)).toEqual([]);
  });
});
