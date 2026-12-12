import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { isSdkClientOutdated } from 'src/engine/core-modules/sdk-client/utils/is-sdk-client-outdated.util';

const WORKSPACE_CUSTOM_APPLICATION_ID = 'c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e6f';
const INSTALLED_APPLICATION_ID = 'b1a4c0d2-6e1f-4a6b-9c1d-0f2e3a4b5c6d';

const workspace = {
  metadataVersion: 7,
  workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
};

const buildWorkspaceCustomApplication = (
  sdkClientMetadataVersion: number | null,
) => ({
  id: WORKSPACE_CUSTOM_APPLICATION_ID,
  universalIdentifier: WORKSPACE_CUSTOM_APPLICATION_ID,
  sourceType: ApplicationRegistrationSourceType.LOCAL,
  sdkClientMetadataVersion,
});

describe('isSdkClientOutdated', () => {
  it('should be current when the workspace custom application client was built at the workspace metadata version', () => {
    expect(
      isSdkClientOutdated({
        application: buildWorkspaceCustomApplication(7),
        workspace,
      }),
    ).toBe(false);
  });

  it('should be outdated when the workspace schema changed since the client was built', () => {
    expect(
      isSdkClientOutdated({
        application: buildWorkspaceCustomApplication(6),
        workspace,
      }),
    ).toBe(true);
  });

  it('should be outdated when the client predates the metadata version stamp', () => {
    expect(
      isSdkClientOutdated({
        application: buildWorkspaceCustomApplication(null),
        workspace,
      }),
    ).toBe(true);
  });

  it('should never be outdated for an application scoped to itself', () => {
    expect(
      isSdkClientOutdated({
        application: {
          id: INSTALLED_APPLICATION_ID,
          universalIdentifier: INSTALLED_APPLICATION_ID,
          sourceType: ApplicationRegistrationSourceType.NPM,
          sdkClientMetadataVersion: null,
        },
        workspace,
      }),
    ).toBe(false);
  });
});
