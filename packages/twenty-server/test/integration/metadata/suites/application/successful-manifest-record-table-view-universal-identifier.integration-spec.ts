import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  getSystemViewUniversalIdentifier,
  type Manifest,
  SYSTEM_VIEW_KEYS,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_VIEW_ID = uuidv4();
const TEST_LAYOUT_ID = uuidv4();
const TEST_TAB_ID = uuidv4();
const TEST_WIDGET_ID = uuidv4();

const PERSON_OBJECT_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.person.universalIdentifier;

const buildManifest = (
  overrides?: Partial<Pick<Manifest, 'views' | 'pageLayouts'>>,
) =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides,
  });

const buildManifestWithRecordTableDashboard = ({
  viewUniversalIdentifier = TEST_VIEW_ID,
  objectUniversalIdentifier = PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
}: {
  viewUniversalIdentifier?: string;
  objectUniversalIdentifier?: string;
} = {}) =>
  buildManifest({
    views: [
      {
        universalIdentifier: TEST_VIEW_ID,
        name: 'RT test view',
        objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
        type: ViewType.TABLE,
        icon: 'IconList',
        position: 0,
      },
    ],
    pageLayouts: [
      {
        universalIdentifier: TEST_LAYOUT_ID,
        name: 'RT dashboard',
        type: PageLayoutType.DASHBOARD,
        tabs: [
          {
            universalIdentifier: TEST_TAB_ID,
            title: 'Tables',
            position: 0,
            layoutMode: PageLayoutTabLayoutMode.GRID,
            widgets: [
              {
                universalIdentifier: TEST_WIDGET_ID,
                title: 'RT test table',
                type: WidgetType.RECORD_TABLE,
                objectUniversalIdentifier,
                position: {
                  layoutMode: PageLayoutTabLayoutMode.GRID,
                  row: 0,
                  column: 0,
                  rowSpan: 4,
                  columnSpan: 6,
                },
                configuration: {
                  configurationType: 'RECORD_TABLE',
                  viewUniversalIdentifier,
                },
              },
            ],
          },
        ],
      },
    ],
  });

describe('Manifest sync - RECORD_TABLE widget view universal identifier', () => {
  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description:
        'App for testing RECORD_TABLE widget viewUniversalIdentifier resolution',
      sourcePath: 'test-manifest-record-table-view-universal-identifier',
    });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('resolves a dashboard RECORD_TABLE widget viewUniversalIdentifier to the concrete view id', async () => {
    const { data, errors } = await syncApplication({
      manifest: buildManifestWithRecordTableDashboard(),
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data?.syncApplication).toBeDefined();

    const [viewRow] = await globalThis.testDataSource.query(
      `SELECT id FROM core."view" WHERE "universalIdentifier" = $1`,
      [TEST_VIEW_ID],
    );

    expect(viewRow?.id).toBeDefined();
    expect(viewRow.id).not.toBe(TEST_VIEW_ID);

    const [widgetRow] = await globalThis.testDataSource.query(
      `SELECT configuration FROM core."pageLayoutWidget" WHERE "universalIdentifier" = $1`,
      [TEST_WIDGET_ID],
    );

    expect(widgetRow?.configuration).toEqual({
      configurationType: 'RECORD_TABLE',
      viewId: viewRow.id,
    });
  }, 60000);

  it('resolves a widget to the index view generated for an object in the same sync', async () => {
    const object = buildDefaultObjectManifest({
      applicationUniversalIdentifier: TEST_APP_ID,
      nameSingular: 'ticket',
      namePlural: 'tickets',
      labelSingular: 'Ticket',
      labelPlural: 'Tickets',
    });
    const indexViewUniversalIdentifier = getSystemViewUniversalIdentifier({
      objectMetadataApplicationUniversalIdentifier: TEST_APP_ID,
      objectUniversalIdentifier: object.universalIdentifier,
      viewKey: SYSTEM_VIEW_KEYS.INDEX,
    });
    const { errors } = await syncApplication({
      manifest: {
        ...buildManifestWithRecordTableDashboard({
          viewUniversalIdentifier: indexViewUniversalIdentifier,
          objectUniversalIdentifier: object.universalIdentifier,
        }),
        objects: [object],
        views: [],
      },
    });

    expect(errors).toBeUndefined();

    const [linkedView] = await globalThis.testDataSource.query(
      `SELECT v."universalIdentifier" FROM core."pageLayoutWidget" w
       JOIN core."view" v ON v.id = (w.configuration->>'viewId')::uuid
       WHERE w."universalIdentifier" = $1`,
      [TEST_WIDGET_ID],
    );
    expect(linkedView?.universalIdentifier).toBe(indexViewUniversalIdentifier);
  }, 60000);

  it('protects a view used by another app and preserves an existing private reference across export and sync', async () => {
    const {
      data: { createView: view },
    } = await createOneView({
      expectToFail: false,
      input: {
        name: 'Workspace view for a record table',
        type: ViewType.TABLE,
        icon: 'IconList',
        objectMetadataId: await findObjectMetadataIdByName('person'),
      },
      gqlFields: 'id universalIdentifier',
    });

    try {
      const installed = await syncApplication({
        manifest: buildManifestWithRecordTableDashboard({
          viewUniversalIdentifier: view.universalIdentifier,
        }),
      });
      expect(installed.errors).toBeUndefined();

      const { errors } = await updateOneView({
        viewId: view.id,
        input: { id: view.id, isPrivate: true },
        gqlFields: 'id',
        expectToFail: true,
      });
      expect(errors?.[0]?.extensions?.userFriendlyMessage).toBe(
        'A view used by a widget cannot be made private',
      );

      await globalThis.testDataSource.query(
        `UPDATE core."view" SET "isPrivate" = true WHERE id = $1`,
        [view.id],
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatViewMaps']);

      const {
        data: { exportApplication: exported },
      } = await exportApplication({
        universalIdentifier: TEST_APP_ID,
      });
      expect(JSON.stringify(exported)).not.toContain(view.universalIdentifier);
      expect(JSON.stringify(exported)).not.toContain(TEST_WIDGET_ID);

      const synced = await syncApplication({
        manifest: exported.manifest,
        inferDeletionFromMissingEntities: true,
      });
      expect(synced.errors).toBeUndefined();

      const [widget] = await globalThis.testDataSource.query(
        `SELECT configuration FROM core."pageLayoutWidget" WHERE "universalIdentifier" = $1 AND "deletedAt" IS NULL`,
        [TEST_WIDGET_ID],
      );
      expect(widget?.configuration.viewId).toBe(view.id);
    } finally {
      await destroyOneView({ viewId: view.id, expectToFail: false });
    }
  }, 60000);
});
