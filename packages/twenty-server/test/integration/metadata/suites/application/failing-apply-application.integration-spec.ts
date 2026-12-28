import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { applyApplicationAndWait } from 'test/integration/metadata/suites/application/utils/apply-application-and-wait.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  createWorkspaceCustomApplicationSyncWorkspace,
  type WorkspaceCustomApplicationSyncWorkspace,
} from 'test/integration/metadata/suites/application/utils/create-workspace-custom-application-sync-workspace.util';
import { findApplyApplicationJobStatus } from 'test/integration/metadata/suites/application/utils/find-apply-application-job-status.util';
import { findInstalledApplicationChanges } from 'test/integration/metadata/suites/application/utils/find-installed-application-changes.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { stubNpmApplicationPackage } from 'test/integration/metadata/suites/application/utils/stub-npm-application-package.util';
import { type NpmRegistryStub } from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { triggerApplyApplication } from 'test/integration/metadata/suites/application/utils/trigger-apply-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type Manifest } from 'twenty-shared/application';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';
import { JobStateEnum } from 'src/engine/core-modules/message-queue/enums/job-state.enum';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

const PACKAGE_NAME = '@twenty-test/applied-app-d9';
const APP_ID = 'e7b1c2d9-0001-4000-a000-000000000001';
const ROLE_ID = 'e7b1c2d9-0002-4000-a000-000000000002';
const OBJECT_ID = 'e7b1c2d9-0003-4000-a000-000000000003';
const FIELD_ID = 'e7b1c2d9-0004-4000-a000-000000000004';
const VERSION = '1.0.0';
const UNREGISTERED_APP_ID = 'e7b1c2d9-0005-4000-a000-000000000005';

const INSTALLED_APPLICATIONS = [
  { universalIdentifier: APP_ID, version: VERSION },
];
const STILL_USED_MESSAGE = `Applications cannot be uninstalled while the manifest still uses them: Test Application (${APP_ID})`;

describe('Apply application should fail', () => {
  let workspace: WorkspaceCustomApplicationSyncWorkspace | undefined;
  let registryStub: NpmRegistryStub | undefined;
  let redisConnection: IORedis;
  let applicationUpgradeQueue: Queue;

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

  beforeAll(async () => {
    jest.useRealTimers();

    redisConnection = new IORedis(
      process.env.REDIS_QUEUE_URL ??
        process.env.REDIS_URL ??
        'redis://localhost:6379',
      { maxRetriesPerRequest: null },
    );
    applicationUpgradeQueue = new Queue(MessageQueue.applicationUpgradeQueue, {
      connection: redisConnection,
    });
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
    await applicationUpgradeQueue.close();
    await redisConnection.quit();
    registryStub?.restore();
    await workspace?.deleteWorkspace();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
    jest.useFakeTimers();
  }, 60000);

  it('when the manifest needs another server version', async () => {
    const manifest = workspace!.manifest;

    const { errors } = await triggerApplyApplication({
      input: {
        manifest: {
          ...manifest,
          application: {
            ...manifest.application,
            requiredServerVersionRange: '>=999.0.0',
          },
        },
      },
      token: workspace!.accessToken,
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('999.0.0');
  }, 60000);

  it('when the application is already being applied', async () => {
    const input = { manifest: workspace!.manifest };
    const token = workspace!.accessToken;

    await applicationUpgradeQueue.pause();

    try {
      const { data } = await triggerApplyApplication({
        input,
        token,
        expectToFail: false,
      });
      const { errors } = await triggerApplyApplication({
        input,
        token,
        expectToFail: true,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].message).toContain('is already being applied');

      const {
        data: { findApplyApplicationJobStatus: otherApplicationStatus },
      } = await findApplyApplicationJobStatus({
        input: {
          universalIdentifier: input.manifest.application.universalIdentifier,
          jobId: data.triggerApplyApplication.jobId.replace(
            workspace!.workspaceId,
            APP_ID,
          ),
        },
        token,
        expectToFail: false,
      });

      expect(otherApplicationStatus).toBeNull();
    } finally {
      await applicationUpgradeQueue.resume();
    }

    await waitForAllJobsToFinish();
  }, 60000);

  it('when an installed application is not registered on the server', async () => {
    expect(
      await applyApplicationAndWait({
        input: {
          manifest: workspace!.manifest,
          installedApplications: [
            { universalIdentifier: UNREGISTERED_APP_ID },
            ...INSTALLED_APPLICATIONS,
          ],
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.FAILED,
      failedReason: expect.stringContaining(UNREGISTERED_APP_ID),
      appliedApplicationChanges: [],
      appliedActions: null,
    });
  }, 60000);

  it('when the sync is refused, keeping what was installed before it', async () => {
    const manifest = buildManifestUsingApp();

    expect(
      await applyApplicationAndWait({
        input: {
          manifest: {
            ...manifest,
            fields: manifest.fields.map((field) =>
              field.universalIdentifier === FIELD_ID
                ? { ...field, name: 'not a valid name' }
                : field,
            ),
          },
          installedApplications: INSTALLED_APPLICATIONS,
        },
        token: workspace!.accessToken,
      }),
    ).toMatchObject({
      state: JobStateEnum.FAILED,
      failedReason: expect.stringContaining('[fieldMetadata]'),
      appliedApplicationChanges: expect.arrayContaining([
        {
          type: InstalledApplicationChangeType.INSTALL,
          universalIdentifier: APP_ID,
        },
      ]),
      appliedActions: null,
    });
  }, 120000);

  it('when the manifest still uses an application to uninstall', async () => {
    const manifest = buildManifestUsingApp();
    const token = workspace!.accessToken;

    await applyApplicationAndWait({
      input: { manifest, installedApplications: INSTALLED_APPLICATIONS },
      token,
    });

    expect(
      await applyApplicationAndWait({
        input: {
          manifest,
          installedApplications: [],
          inferDeletionFromMissingEntities: true,
          approvedDeletionUniversalIdentifiers: [APP_ID],
        },
        token,
      }),
    ).toMatchObject({
      state: JobStateEnum.FAILED,
      failedReason: expect.stringContaining(STILL_USED_MESSAGE),
      appliedApplicationChanges: [],
    });

    const { errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: manifest.application.universalIdentifier,
        installedApplications: [],
        inferDeletionFromMissingEntities: true,
        manifest,
      },
      token,
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain(STILL_USED_MESSAGE);
  }, 180000);
});
