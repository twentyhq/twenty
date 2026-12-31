import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { type Manifest } from 'twenty-shared/application';
import { FieldMetadataType, ViewType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const APP_A_ID = uuidv4();
const APP_A_ROLE_ID = uuidv4();
const APP_A_REFERENCE_FIELD_ID = uuidv4();

const APP_B_ID = uuidv4();
const APP_B_ROLE_ID = uuidv4();
const APP_B_PRIORITY_FIELD_ID = uuidv4();
const APP_B_VIEW_ID = uuidv4();
const APP_B_REFERENCE_VIEW_FIELD_ID = uuidv4();
const APP_B_PRIORITY_VIEW_FIELD_ID = uuidv4();

const DEAL_OBJECT = buildDefaultObjectManifest({
  applicationUniversalIdentifier: APP_A_ID,
  nameSingular: 'crossAppDeal',
  namePlural: 'crossAppDeals',
  labelSingular: 'Cross App Deal',
  labelPlural: 'Cross App Deals',
  additionalFields: [
    {
      universalIdentifier: APP_A_REFERENCE_FIELD_ID,
      type: FieldMetadataType.TEXT,
      name: 'reference',
      label: 'Reference',
    },
  ],
});

const REFERENCE_VIEW_FIELD = {
  universalIdentifier: APP_B_REFERENCE_VIEW_FIELD_ID,
  fieldMetadataUniversalIdentifier: APP_A_REFERENCE_FIELD_ID,
  position: 0,
};

// The field belongs to app B, so only the view leads to app A's object
const PRIORITY_VIEW_FIELD = {
  universalIdentifier: APP_B_PRIORITY_VIEW_FIELD_ID,
  fieldMetadataUniversalIdentifier: APP_B_PRIORITY_FIELD_ID,
  position: 1,
};

const buildAppBManifest = (
  viewFields: NonNullable<Manifest['views'][number]['fields']>,
): Manifest =>
  buildBaseManifest({
    appId: APP_B_ID,
    roleId: APP_B_ROLE_ID,
    overrides: {
      roles: [
        {
          universalIdentifier: APP_B_ROLE_ID,
          label: 'App B Deal Role',
          description: 'Role owned by App B',
        },
      ],
      fields: [
        {
          universalIdentifier: APP_B_PRIORITY_FIELD_ID,
          type: FieldMetadataType.TEXT,
          name: 'priority',
          label: 'Priority',
          objectUniversalIdentifier: DEAL_OBJECT.universalIdentifier,
        },
      ],
      views: [
        {
          universalIdentifier: APP_B_VIEW_ID,
          name: 'App B Deals',
          objectUniversalIdentifier: DEAL_OBJECT.universalIdentifier,
          type: ViewType.TABLE,
          icon: 'IconTable',
          fields: viewFields,
        },
      ],
    },
  });

describe('Sync application adding only a view field to its view on another app object', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_A_ID,
      name: 'App A',
      description: 'App owning the deal object',
      sourcePath: 'test-sync-view-field-cross-app-object-app-a',
    });

    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_B_ID,
      name: 'App B',
      description: 'App owning a field and a view on the deal object',
      sourcePath: 'test-sync-view-field-cross-app-object-app-b',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_A_ID,
        roleId: APP_A_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: APP_A_ROLE_ID,
              label: 'App A Deal Role',
              description: 'Role owned by App A',
            },
          ],
          objects: [DEAL_OBJECT],
        },
      }),
      expectToFail: false,
    });

    await syncApplication({
      manifest: buildAppBManifest([REFERENCE_VIEW_FIELD]),
      expectToFail: false,
    });
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_B_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_A_ID,
    });
  });

  it('creates the view field, then has nothing left to sync', async () => {
    const manifest = buildAppBManifest([
      REFERENCE_VIEW_FIELD,
      PRIORITY_VIEW_FIELD,
    ]);

    const { data, errors } = await syncApplication({
      manifest,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data.syncApplication.actions).toEqual([
      expect.objectContaining({ type: 'create', metadataName: 'viewField' }),
    ]);

    const [viewField] = await globalThis.testDataSource.query(
      `SELECT view."universalIdentifier" AS "viewUniversalIdentifier"
       FROM core."viewField" "viewField"
       JOIN core."view" view ON view.id = "viewField"."viewId"
       WHERE "viewField"."universalIdentifier" = $1`,
      [APP_B_PRIORITY_VIEW_FIELD_ID],
    );

    expect(viewField).toEqual({ viewUniversalIdentifier: APP_B_VIEW_ID });

    const { data: secondSyncData, errors: secondSyncErrors } =
      await syncApplication({ manifest, expectToFail: false });

    expect(secondSyncErrors).toBeUndefined();
    expect(secondSyncData.syncApplication.actions).toEqual([]);
  }, 120000);
});
