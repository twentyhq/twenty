import { getRoleApplicationsToUpsert } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationsToUpsert';

describe('getRoleApplicationsToUpsert', () => {
  it('gives one entry per installed app, as each app shows', () => {
    expect(
      getRoleApplicationsToUpsert({
        role: {
          canAccessAllApplications: false,
          roleApplications: [
            {
              id: 'exa-entry-id',
              roleId: 'role-id',
              authorizedApplicationId: 'exa-id',
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
            {
              id: 'uninstalled-entry-id',
              roleId: 'role-id',
              authorizedApplicationId: 'uninstalled-id',
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
        },
        applications: [
          {
            id: 'custom-id',
            name: 'Custom',
            isWorkspaceCustomApplication: true,
          },
          { id: 'exa-id', name: 'Exa', isWorkspaceCustomApplication: false },
          {
            id: 'linkedin-id',
            name: 'LinkedIn',
            isWorkspaceCustomApplication: false,
          },
        ],
      }),
    ).toEqual([
      {
        authorizedApplicationId: 'custom-id',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
      {
        authorizedApplicationId: 'exa-id',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
      {
        authorizedApplicationId: 'linkedin-id',
        canAccessApplication: false,
        canAccessAllPermissionFlags: false,
      },
    ]);
  });
});
