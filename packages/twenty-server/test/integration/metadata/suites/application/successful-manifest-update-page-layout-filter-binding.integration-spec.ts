import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { findPageLayouts } from 'test/integration/metadata/suites/page-layout/utils/find-page-layouts.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  AggregateOperations,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const APPLICATION_ID = v4();
const ROLE_ID = v4();
const LAYOUT_ID = v4();
const TAB_ID = v4();
const WIDGET_ID = v4();
const DASHBOARD_NAME = 'App dashboard with a workspace filter';
const WIDGET_POSITION = {
  layoutMode: PageLayoutTabLayoutMode.GRID,
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 1,
} as const;

const buildManifest = (objectName: 'opportunity' | 'task') => {
  const object = STANDARD_OBJECTS[objectName];

  return buildBaseManifest({
    appId: APPLICATION_ID,
    roleId: ROLE_ID,
    overrides: {
      pageLayouts: [
        {
          universalIdentifier: LAYOUT_ID,
          name: DASHBOARD_NAME,
          type: PageLayoutType.DASHBOARD,
          tabs: [
            {
              universalIdentifier: TAB_ID,
              title: 'Overview',
              position: 0,
              layoutMode: PageLayoutTabLayoutMode.GRID,
              widgets: [
                {
                  universalIdentifier: WIDGET_ID,
                  title: 'Total records',
                  type: WidgetType.GRAPH,
                  objectUniversalIdentifier: object.universalIdentifier,
                  position: WIDGET_POSITION,
                  configuration: {
                    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
                    aggregateFieldMetadataUniversalIdentifier:
                      object.fields.id.universalIdentifier,
                    aggregateOperation: AggregateOperations.COUNT,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  });
};

describe('Manifest sync with a workspace dashboard filter binding', () => {
  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_ID,
      name: 'Dashboard filter binding test app',
      description: 'An app with a dashboard widget that changes its object',
      sourcePath: 'test-app-dashboard-filter-binding',
    });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_ID,
    });
  });

  it('switches off an incompatible workspace binding when an app updates its widget', async () => {
    await syncApplication({ manifest: buildManifest('opportunity') });

    const { data: layouts } = await findPageLayouts({
      input: undefined,
      gqlFields: 'id name tabs { id widgets { id objectMetadataId } }',
    });
    const layout = layouts.getPageLayouts.find(
      ({ name }) => name === DASHBOARD_NAME,
    );

    jestExpectToBeDefined(layout);

    const tab = layout.tabs?.[0];

    jestExpectToBeDefined(tab);

    const widget = tab.widgets?.[0];

    jestExpectToBeDefined(widget);

    const { objects } = await findManyObjectMetadata({
      input: { filter: {}, paging: { first: 100 } },
      gqlFields: 'id nameSingular fieldsList { id name }',
    });
    const opportunity = objects.find(
      ({ id }) => id === widget.objectMetadataId,
    );
    const task = objects.find(({ nameSingular }) => nameSingular === 'task');
    const closeDate = opportunity?.fieldsList?.find(
      ({ name }) => name === 'closeDate',
    );
    const idField = opportunity?.fieldsList?.find(({ name }) => name === 'id');

    jestExpectToBeDefined(opportunity);
    jestExpectToBeDefined(task);
    jestExpectToBeDefined(closeDate);
    jestExpectToBeDefined(idField);

    const filterId = v4();
    const { data: saved } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        id: layout.id,
        name: DASHBOARD_NAME,
        type: PageLayoutType.DASHBOARD,
        objectMetadataId: null,
        tabs: [
          {
            id: tab.id,
            title: 'Overview',
            position: 0,
            widgets: [
              {
                id: widget.id,
                pageLayoutTabId: tab.id,
                title: 'Total records',
                type: WidgetType.GRAPH,
                objectMetadataId: opportunity.id,
                position: WIDGET_POSITION,
                configuration: {
                  configurationType: WidgetConfigurationType.AGGREGATE_CHART,
                  aggregateFieldMetadataId: idField.id,
                  aggregateOperation: AggregateOperations.COUNT,
                },
              },
            ],
          },
        ],
        filters: [
          {
            id: filterId,
            label: 'Reporting period',
            type: PageLayoutFilterType.DATE,
            position: 0,
            bindings: [
              { pageLayoutWidgetId: widget.id, fieldMetadataId: closeDate.id },
            ],
          },
        ],
      },
      gqlFields:
        'filters { id bindings { pageLayoutWidgetId fieldMetadataId } }',
    });

    expect(saved.updatePageLayoutWithTabsAndWidgets.filters).toMatchObject([
      {
        id: filterId,
        bindings: [
          { pageLayoutWidgetId: widget.id, fieldMetadataId: closeDate.id },
        ],
      },
    ]);

    await syncApplication({ manifest: buildManifest('task') });

    const { data: updated } = await findOnePageLayout({
      input: { id: layout.id },
      gqlFields:
        'tabs { widgets { id objectMetadataId } } filters { id bindings { id } }',
    });

    expect(updated.getPageLayout).toMatchObject({
      tabs: [{ widgets: [{ id: widget.id, objectMetadataId: task.id }] }],
      filters: [{ id: filterId, bindings: [] }],
    });

    await syncApplication({ manifest: buildManifest('opportunity') });

    const { data: restored } = await findOnePageLayout({
      input: { id: layout.id },
      gqlFields: 'filters { id bindings { id } }',
    });

    expect(restored.getPageLayout?.filters).toMatchObject([
      { id: filterId, bindings: [] },
    ]);
  }, 60000);
});
