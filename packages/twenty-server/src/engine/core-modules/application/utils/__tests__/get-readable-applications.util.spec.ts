import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getReadableApplications } from 'src/engine/core-modules/application/utils/get-readable-applications.util';

const WORKSPACE_CUSTOM_APPLICATION_ID = 'c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e6f';

const INSTALLED_APPLICATION_ID = 'b1a4c0d2-6e1f-4a6b-9c1d-0f2e3a4b5c6d';

const workspaceCustomApplication = {
  id: WORKSPACE_CUSTOM_APPLICATION_ID,
  universalIdentifier: WORKSPACE_CUSTOM_APPLICATION_ID,
  sourceType: ApplicationRegistrationSourceType.LOCAL,
};

const installedApplication = {
  id: INSTALLED_APPLICATION_ID,
  universalIdentifier: INSTALLED_APPLICATION_ID,
  sourceType: ApplicationRegistrationSourceType.NPM,
};

const oauthOnlyApplication = {
  ...installedApplication,
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};

describe('getReadableApplications', () => {
  it.each([
    ['without a calling application', undefined],
    ['to an OAuth client', oauthOnlyApplication],
    ['to the workspace custom application', workspaceCustomApplication],
  ])(
    'should read every application %s without looking up the flag',
    async (_title, callingApplication) => {
      const hasApplicationsPermissionFlag = jest.fn();

      await expect(
        getReadableApplications({
          callingApplication,
          workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
          hasApplicationsPermissionFlag,
        }),
      ).resolves.toEqual({ type: 'all' });
      expect(hasApplicationsPermissionFlag).not.toHaveBeenCalled();
    },
  );

  it('should read every application to an application holding APPLICATIONS', async () => {
    await expect(
      getReadableApplications({
        callingApplication: installedApplication,
        workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
        hasApplicationsPermissionFlag: async () => true,
      }),
    ).resolves.toEqual({ type: 'all' });
  });

  it('should only read its own application to an application without APPLICATIONS', async () => {
    await expect(
      getReadableApplications({
        callingApplication: installedApplication,
        workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
        hasApplicationsPermissionFlag: async () => false,
      }),
    ).resolves.toEqual({
      type: 'own',
      applicationId: INSTALLED_APPLICATION_ID,
    });
  });
});
