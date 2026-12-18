import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRoleApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleApplications';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const INSTALLED_APPLICATION = {
  description: null,
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

describe('getRoleApplications', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('lists installed apps by name, without Twenty itself', () => {
    expect(
      getRoleApplications({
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
      { id: 'custom-id', name: 'Custom', isWorkspaceCustomApplication: true },
      { id: 'exa-id', name: 'Exa', isWorkspaceCustomApplication: false },
      {
        id: 'linkedin-id',
        name: 'LinkedIn',
        isWorkspaceCustomApplication: false,
      },
    ]);
  });

  it('lists nothing before the workspace is loaded', () => {
    expect(getRoleApplications(null)).toEqual([]);
  });
});
