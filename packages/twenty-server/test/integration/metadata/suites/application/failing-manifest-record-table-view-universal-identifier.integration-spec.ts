import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { type PageLayoutWidgetManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_LAYOUT_ID = uuidv4();
const TEST_TAB_ID = uuidv4();
const TEST_WIDGET_ID = 'a0000000-0000-4000-8000-00000000000a';
const UNKNOWN_VIEW_ID = 'b0000000-0000-4000-8000-00000000000b';

const PERSON_OBJECT_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.person.universalIdentifier;

const buildManifest = ({
  type,
  configuration,
}: Pick<PageLayoutWidgetManifest, 'type' | 'configuration'>) =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides: {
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
                  type,
                  objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                  position: {
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    row: 0,
                    column: 0,
                    rowSpan: 4,
                    columnSpan: 6,
                  },
                  configuration,
                },
              ],
            },
          ],
        },
      ],
    },
  });

describe('Failing manifest sync - RECORD_TABLE widget with unknown view universal identifier', () => {
  let privateView: { id: string; universalIdentifier: string };

  beforeAll(async () => {
    const { data } = await createOneView({
      expectToFail: false,
      input: {
        name: 'Private widget view',
        objectMetadataId: await findObjectMetadataIdByName('person'),
        type: ViewType.TABLE,
        icon: 'IconUser',
        isPrivate: true,
      },
      gqlFields: 'id universalIdentifier',
    });

    privateView = data.createView;
  });

  afterAll(async () => {
    await destroyOneView({ expectToFail: false, viewId: privateView.id });
  });

  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description:
        'App for testing a RECORD_TABLE widget referencing an unknown view universal identifier',
      sourcePath:
        'test-manifest-record-table-unknown-view-universal-identifier',
    });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('rejects a dashboard RECORD_TABLE widget whose target view does not exist', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifest({
        type: WidgetType.RECORD_TABLE,
        configuration: {
          configurationType: 'RECORD_TABLE',
          viewUniversalIdentifier: UNKNOWN_VIEW_ID,
        },
      }),
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);

  it.each([WidgetType.RECORD_TABLE, WidgetType.FIELDS] as const)(
    'reports a private or missing %s view the same way during dry-run and apply',
    async (widgetType) => {
      for (const viewUniversalIdentifier of [
        privateView.universalIdentifier,
        UNKNOWN_VIEW_ID,
      ]) {
        for (const dryRun of [true, false]) {
          const { errors } = await syncApplication({
            manifest: buildManifest({
              type: widgetType,
              configuration: {
                configurationType: widgetType,
                viewUniversalIdentifier,
              },
            }),
            dryRun,
            expectToFail: true,
          });

          expect(errors).toMatchObject([
            {
              message: `View not found for universal identifier: ${viewUniversalIdentifier}`,
              extensions: { code: 'NOT_FOUND' },
            },
          ]);
        }
      }
    },
    60000,
  );

  it('clears the optional view when a FIELD widget is updated to reference a private view', async () => {
    const fieldWidgetManifest = (viewId: string) =>
      buildManifest({
        type: WidgetType.FIELD,
        configuration: {
          configurationType: 'FIELD',
          fieldDisplayMode: 'VIEW',
          fieldMetadataId:
            STANDARD_OBJECTS.person.fields.jobTitle.universalIdentifier,
          viewId,
        },
      });

    const installed = await syncApplication({
      manifest: fieldWidgetManifest(
        STANDARD_OBJECTS.person.views.personRecordPageFields
          .universalIdentifier,
      ),
    });
    expect(installed.errors).toBeUndefined();

    const updated = await syncApplication({
      manifest: fieldWidgetManifest(privateView.universalIdentifier),
    });
    expect(updated.errors).toBeUndefined();
    expect(updated.data.syncApplication.actions).toContainEqual(
      expect.objectContaining({
        type: 'update',
        metadataName: 'pageLayoutWidget',
      }),
    );

    const [widget] = await globalThis.testDataSource.query(
      `SELECT configuration FROM core."pageLayoutWidget" WHERE "universalIdentifier" = $1 AND "deletedAt" IS NULL`,
      [TEST_WIDGET_ID],
    );

    expect(widget.configuration.configurationType).toBe('FIELD');
    expect(widget.configuration.viewId).toBeUndefined();
  }, 60000);
});
