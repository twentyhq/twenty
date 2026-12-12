import { randomUUID } from 'node:crypto';

import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { FieldMetadataType } from 'twenty-shared/types';

import { WORKSPACE_CUSTOM_APPLICATION_NAME } from 'src/engine/core-modules/application/constants/workspace-custom-application.constant';

const OTHER_APP_ID = randomUUID();
const OTHER_APP_ROLE_ID = randomUUID();
const SHARED_VARIABLE_KEY = 'API_KEY';

const OTHER_APP_OBJECT = buildDefaultObjectManifest({
  applicationUniversalIdentifier: OTHER_APP_ID,
  nameSingular: 'sharedKeyInvoice',
  namePlural: 'sharedKeyInvoices',
  labelSingular: 'Shared Key Invoice',
  labelPlural: 'Shared Key Invoices',
});

describe('Sync workspace custom application with an application variable key used by another application', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: OTHER_APP_ID,
      name: 'Shared variable key app',
      description: 'Installed application defining API_KEY',
      sourcePath: 'test-shared-application-variable-key',
    });

    const baseManifest = buildBaseManifest({
      appId: OTHER_APP_ID,
      roleId: OTHER_APP_ROLE_ID,
      overrides: {
        roles: [
          {
            universalIdentifier: OTHER_APP_ROLE_ID,
            label: 'Shared variable key role',
            description: 'Role owned by the shared variable key app',
          },
        ],
        objects: [OTHER_APP_OBJECT],
      },
    });

    await syncApplication({
      manifest: {
        ...baseManifest,
        application: {
          ...baseManifest.application,
          applicationVariables: {
            [SHARED_VARIABLE_KEY]: {
              universalIdentifier: randomUUID(),
              type: FieldMetadataType.TEXT,
              value: 'other-application-value',
              scope: 'WORKSPACE',
            },
          },
        },
      },
      expectToFail: false,
    });
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: OTHER_APP_ID,
    });
  });

  it('should accept the key, since application variable keys are scoped to their application', async () => {
    const { data: applicationsData } = await findManyApplications({
      expectToFail: false,
    });
    const customApplication = applicationsData.findManyApplications.find(
      ({ name }) => name === WORKSPACE_CUSTOM_APPLICATION_NAME,
    );

    jestExpectToBeDefined(customApplication);

    const { data } = await exportApplication({
      universalIdentifier: customApplication.universalIdentifier,
      expectToFail: false,
    });
    const customManifest = data.exportApplication.manifest;

    const { data: syncData, errors } = await syncApplication({
      manifest: {
        ...customManifest,
        application: {
          ...customManifest.application,
          applicationVariables: {
            ...customManifest.application.applicationVariables,
            [SHARED_VARIABLE_KEY]: {
              universalIdentifier: randomUUID(),
              type: FieldMetadataType.TEXT,
              value: 'custom-application-value',
              scope: 'WORKSPACE',
            },
          },
        },
        fields: [
          ...customManifest.fields,
          {
            universalIdentifier: randomUUID(),
            type: FieldMetadataType.TEXT,
            name: 'customApplicationNote',
            label: 'Custom application note',
            objectUniversalIdentifier: OTHER_APP_OBJECT.universalIdentifier,
          },
        ],
      },
      dryRun: true,
      inferDeletionFromMissingEntities: false,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(syncData.syncApplication.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'create',
          metadataName: 'applicationVariable',
        }),
      ]),
    );
  }, 60000);
});
