import { applyApplicationAndWait } from 'test/integration/metadata/suites/application/utils/apply-application-and-wait.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  createWorkspaceCustomApplicationSyncWorkspace,
  type WorkspaceCustomApplicationSyncWorkspace,
} from 'test/integration/metadata/suites/application/utils/create-workspace-custom-application-sync-workspace.util';
import { findInstalledApplicationChanges } from 'test/integration/metadata/suites/application/utils/find-installed-application-changes.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { stubNpmApplicationPackage } from 'test/integration/metadata/suites/application/utils/stub-npm-application-package.util';
import { type NpmRegistryStub } from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type Manifest } from 'twenty-shared/application';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';
import { JobStateEnum } from 'src/engine/core-modules/message-queue/enums/job-state.enum';

const PACKAGE_NAME = '@twenty-test/applied-app-d8';
const APP_ID = 'e7b1c2d8-0001-4000-a000-000000000001';
const ROLE_ID = 'e7b1c2d8-0002-4000-a000-000000000002';
const OBJECT_ID = 'e7b1c2d8-0003-4000-a000-000000000003';
const FIELD_ID = 'e7b1c2d8-0004-4000-a000-000000000004';
const VERSION = '1.0.0';

const INSTALLED_APPLICATIONS = [
  { universalIdentifier: APP_ID, version: VERSION },
];
const UNINSTALL = {
  type: InstalledApplicationChangeType.UNINSTALL,
  universalIdentifier: APP_ID,
};
const FIELD_DELETION = expect.objectContaining({
  type: 'delete',
  metadataName: 'fieldMetadata',
  universalIdentifier: FIELD_ID,
});

// Each test starts from what the previous one left in the workspace
describe('Apply application should succeed', () => {
  let workspace: WorkspaceCustomApplicationSyncWorkspace | undefined;
  let registryStub: NpmRegistryStub | undefined;

  // Only syncs once the application that owns the object is installed
  const buildManifestUsingApp = (): Manifest => ({
    ...workspace!.manifest,
    fields: [
      ...workspace!.manifest.fields,
      {
        universalIdentifier: FIELD_ID,
        objectUniversalIdentifier: OBJECT_ID,
        type: FieldMetadataType.TEXT,
        name: 'reviewNote',
        label: 'Review note',
      },
    ],
  });

  const findUninstalls = async () => {
    const { data } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier:
          workspace!.manifest.application.universalIdentifier,
        installedApplications: [],
        inferDeletionFromMissingEntities: true,
      },
      gqlFields: 'type universalIdentifier',
      token: workspace!.accessToken,
      expectToFail: false,
    });

    return data.findInstalledApplicationChanges;
  };

  beforeAll(async () => {
    jest.useRealTimers();

    workspace = await createWorkspaceCustomApplicationSyncWorkspace();

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED,
      value: true,
      workspaceId: workspace.workspaceId,
      expectToFail: false,
    });
    await insertCatalogApplicationRegistration({
      universalIdentifier: APP_ID,
      name: 'Applied App',
      sourcePackage: PACKAGE_NAME,
      latestAvailableVersion: VERSION,
    });
    registryStub = await stubNpmApplicationPackage({
      packageName: PACKAGE_NAME,
      version: VERSION,
      manifest: buildBaseManifest({
        appId: APP_ID,
        roleId: ROLE_ID,
        overrides: {
          objects: [
            buildDefaultObjectManifest({
              applicationUniversalIdentifier: APP_ID,
              universalIdentifier: OBJECT_ID,
              nameSingular: 'appliedInvoice',
              namePlural: 'appliedInvoices',
              labelSingular: 'Applied invoice',
              labelPlural: 'Applied invoices',
            }),
          ],
        },
      }),
    });
  }, 120000);

  afterAll(async () => {
    registryStub?.restore();
    await workspace?.deleteWorkspace();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
    jest.useFakeTimers();
  }, 60000);

  it('to install an application before syncing the metadata that uses it', async () => {
    const status = await applyApplicationAndWait({
      input: {
        manifest: buildManifestUsingApp(),
        installedApplications: INSTALLED_APPLICATIONS,
      },
      token: workspace!.accessToken,
    });

    expect(status).toMatchObject({
      state: JobStateEnum.COMPLETED,
      failedReason: null,
      appliedApplicationChanges: [
        {
          type: InstalledApplicationChangeType.INSTALL,
          universalIdentifier: APP_ID,
        },
        {
          type: InstalledApplicationChangeType.DISABLE_AUTO_UPGRADE,
          universalIdentifier: APP_ID,
        },
      ],
      appliedActions: expect.arrayContaining([
        expect.objectContaining({
          type: 'create',
          metadataName: 'fieldMetadata',
        }),
      ]),
      unapprovedUninstalls: [],
      unapprovedActions: [],
    });
  }, 120000);

  it('to change nothing when applied again', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: buildManifestUsingApp(),
          installedApplications: INSTALLED_APPLICATIONS,
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.COMPLETED,
      appliedApplicationChanges: [],
      appliedActions: [],
    });
  }, 120000);

  it('to stop before changing anything when an uninstall is not approved', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: workspace!.manifest,
          installedApplications: [],
          inferDeletionFromMissingEntities: true,
          approvedDeletionUniversalIdentifiers: [FIELD_ID],
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.COMPLETED,
      appliedApplicationChanges: [],
      appliedActions: null,
      unapprovedUninstalls: [UNINSTALL],
      unapprovedActions: [],
    });
    expect(await findUninstalls()).toEqual([UNINSTALL]);
  }, 120000);

  it('to stop before the sync when a field deletion is not approved', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: workspace!.manifest,
          installedApplications: [],
          inferDeletionFromMissingEntities: true,
          approvedDeletionUniversalIdentifiers: [APP_ID],
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.COMPLETED,
      appliedActions: null,
      unapprovedUninstalls: [],
      unapprovedActions: [FIELD_DELETION],
    });
    expect(await findUninstalls()).toEqual([UNINSTALL]);
  }, 120000);

  it('to uninstall nothing when no installed application is sent', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: buildManifestUsingApp(),
          inferDeletionFromMissingEntities: true,
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.COMPLETED,
      appliedApplicationChanges: [],
      unapprovedUninstalls: [],
    });
    expect(await findUninstalls()).toEqual([UNINSTALL]);
  }, 120000);

  it('to uninstall an application after the sync that stops using it', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: workspace!.manifest,
          installedApplications: [],
          inferDeletionFromMissingEntities: true,
          approvedDeletionUniversalIdentifiers: [APP_ID, FIELD_ID],
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.COMPLETED,
      appliedApplicationChanges: [UNINSTALL],
      appliedActions: expect.arrayContaining([FIELD_DELETION]),
    });
    expect(await findUninstalls()).toEqual([]);
  }, 120000);
});
