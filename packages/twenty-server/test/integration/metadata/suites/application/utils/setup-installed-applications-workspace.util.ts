import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  createWorkspaceCustomApplicationSyncWorkspace,
  type WorkspaceCustomApplicationSyncWorkspace,
} from 'test/integration/metadata/suites/application/utils/create-workspace-custom-application-sync-workspace.util';
import { loginAsTwentyCli } from 'test/integration/metadata/suites/application/utils/login-as-twenty-cli.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey } from 'twenty-shared/types';

type TestApplication = { appId: string; roleId: string; name: string };

export const setupInstalledApplicationsWorkspace = async ({
  versionedApplication,
  versionlessApplication,
}: {
  versionedApplication: TestApplication;
  versionlessApplication: TestApplication;
}): Promise<{
  workspace: WorkspaceCustomApplicationSyncWorkspace;
  cleanup: () => Promise<void>;
}> => {
  const workspace = await createWorkspaceCustomApplicationSyncWorkspace();

  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED,
    value: true,
    workspaceId: workspace.workspaceId,
    expectToFail: false,
  });

  for (const { appId, name } of [
    versionedApplication,
    versionlessApplication,
  ]) {
    await setupApplicationForSync({
      applicationUniversalIdentifier: appId,
      name,
      description: 'App installed next to the workspace custom application',
      sourcePath: appId,
      token: workspace.accessToken,
    });
  }

  const { appId, roleId, name } = versionedApplication;
  const baseManifest = buildBaseManifest({ appId, roleId });

  // Only a sync sets the version, so the other application keeps none
  await syncApplication({
    manifest: {
      ...baseManifest,
      application: { ...baseManifest.application, displayName: name },
    },
    token: workspace.accessToken,
    expectToFail: false,
  });

  // Signing in with the CLI adds its OAuth client to the workspace applications
  await loginAsTwentyCli(workspace.accessToken);

  return {
    workspace,
    cleanup: async () => {
      await workspace.deleteWorkspace();

      for (const applicationUniversalIdentifier of [
        versionedApplication.appId,
        versionlessApplication.appId,
      ]) {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier,
        });
      }
    },
  };
};
