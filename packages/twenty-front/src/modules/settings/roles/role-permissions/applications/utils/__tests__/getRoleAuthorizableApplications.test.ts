import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { getRoleAuthorizableApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleAuthorizableApplications';

const INSTALLED_APPLICATION = {
  description: null,
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

describe('getRoleAuthorizableApplications', () => {
  it('lists installed apps by name, without the ones every role may use', () => {
    expect(
      getRoleAuthorizableApplications({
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
            name: 'Custom',
            universalIdentifier: 'workspace-custom',
          },
          {
            ...INSTALLED_APPLICATION,
            id: 'exa-id',
            name: 'Exa',
            universalIdentifier: 'exa',
          },
        ],
      }).map(({ name }) => name),
    ).toEqual(['Exa', 'LinkedIn']);
  });

  it('lists nothing before the workspace is loaded', () => {
    expect(getRoleAuthorizableApplications(null)).toEqual([]);
  });
});
