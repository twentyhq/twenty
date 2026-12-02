import { randomUUID } from 'node:crypto';

import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { upsertFieldsWidget } from 'test/integration/metadata/suites/view-field-group/utils/upsert-fields-widget.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { upsertViewWidget } from 'test/integration/metadata/suites/view/utils/upsert-view-widget.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { PageLayoutTabLayoutMode, WidgetType } from 'twenty-shared/types';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const GRID_POSITION = {
  layoutMode: PageLayoutTabLayoutMode.GRID as const,
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 1,
};

const turnIntoFieldsWidget = async ({
  widgetId,
  viewId,
}: {
  widgetId: string;
  viewId: string;
}) => {
  await global.testDataSource.query(
    `UPDATE core."pageLayoutWidget"
     SET type = $2, configuration = jsonb_build_object('configurationType', $2::text, 'viewId', $3::text)
     WHERE id = $1`,
    [widgetId, WidgetConfigurationType.FIELDS, viewId],
  );

  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
    'flatPageLayoutWidgetMaps',
  ]);
};

const countViewChildren = async (viewId: string) => {
  const [row] = await global.testDataSource.query(
    `SELECT
      (SELECT count(*)::int FROM core."viewField" WHERE "viewId" = $1 AND "isActive" = true) AS "viewFields",
      (SELECT count(*)::int FROM core."viewSort" WHERE "viewId" = $1) AS "viewSorts"`,
    [viewId],
  );

  return row;
};

describe('Widget upserts on another member private view should fail', () => {
  let privateViewId: string;
  let pageLayoutId: string;
  let recordTableWidgetId: string;
  let fieldsWidgetId: string;

  beforeAll(async () => {
    const { viewId } = await createViewWithChildren({
      name: `Private widget view ${randomUUID().slice(0, 8)}`,
      isPrivate: true,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });

    privateViewId = viewId;

    const objectMetadataId = await findObjectMetadataIdByName('opportunity');

    const { data: layoutData } = await createOnePageLayout({
      expectToFail: false,
      input: { name: 'Widgets on a private view' },
    });

    pageLayoutId = layoutData.createPageLayout.id;

    const { data: tabData } = await createOnePageLayoutTab({
      expectToFail: false,
      input: { title: 'Private view tab', pageLayoutId },
    });

    const pageLayoutTabId = tabData.createPageLayoutTab.id;

    const { data: recordTableWidgetData } = await createOnePageLayoutWidget({
      expectToFail: false,
      input: {
        title: 'Record table on a private view',
        type: WidgetType.RECORD_TABLE,
        pageLayoutTabId,
        objectMetadataId,
        position: GRID_POSITION,
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: privateViewId,
        },
      },
    });

    recordTableWidgetId = recordTableWidgetData.createPageLayoutWidget.id;

    const { data: fieldsWidgetData } = await createOnePageLayoutWidget({
      expectToFail: false,
      input: {
        title: 'Fields on a private view',
        type: WidgetType.RECORD_TABLE,
        pageLayoutTabId,
        objectMetadataId,
        position: GRID_POSITION,
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: privateViewId,
        },
      },
    });

    fieldsWidgetId = fieldsWidgetData.createPageLayoutWidget.id;

    await turnIntoFieldsWidget({
      widgetId: fieldsWidgetId,
      viewId: privateViewId,
    });
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
    await destroyOneView({
      viewId: privateViewId,
      expectToFail: false,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
  });

  it('should not write the view through upsertViewWidget', async () => {
    const childCountBefore = await countViewChildren(privateViewId);

    const { errors } = await upsertViewWidget({
      expectToFail: true,
      input: { widgetId: recordTableWidgetId, viewSorts: [] },
    });

    expect(errors?.[0]?.message).toBe('View not found for widget');
    expect(await countViewChildren(privateViewId)).toEqual(childCountBefore);
  });

  it('should not write the view through upsertFieldsWidget', async () => {
    const childCountBefore = await countViewChildren(privateViewId);

    const { errors } = await upsertFieldsWidget({
      expectToFail: true,
      input: { widgetId: fieldsWidgetId, fields: [] },
    });

    expect(errors?.[0]?.message).toBe('View not found for widget');
    expect(await countViewChildren(privateViewId)).toEqual(childCountBefore);
  });
});
