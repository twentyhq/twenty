import { randomUUID } from 'node:crypto';

import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { PageLayoutTabLayoutMode, WidgetType } from 'twenty-shared/types';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const GRID_POSITION = {
  layoutMode: PageLayoutTabLayoutMode.GRID as const,
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 1,
};

const expectValidationError = (errors: unknown, userFriendlyMessage: string) =>
  expect(errors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        extensions: expect.objectContaining({
          code: 'METADATA_VALIDATION_FAILED',
          userFriendlyMessage,
        }),
      }),
    ]),
  );

describe('Page layout widgets on private views should fail', () => {
  const suffix = randomUUID().slice(0, 8);
  let objectMetadataId: string;
  let otherMemberPrivateViewId: string;
  let ownPrivateViewId: string;
  let sharedViewId: string;
  let pageLayoutId: string;
  let pageLayoutTabId: string;
  let sharedViewWidgetId: string;

  const createRecordTableWidget = ({
    viewId,
    expectToFail,
  }: {
    viewId: string;
    expectToFail: boolean;
  }) =>
    createOnePageLayoutWidget({
      expectToFail,
      input: {
        title: `Record table ${randomUUID().slice(0, 8)}`,
        type: WidgetType.RECORD_TABLE,
        pageLayoutTabId,
        objectMetadataId,
        position: GRID_POSITION,
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId,
        },
      },
    });

  beforeAll(async () => {
    objectMetadataId = await findObjectMetadataIdByName('opportunity');

    otherMemberPrivateViewId = await createOneViewOnObject({
      objectNameSingular: 'opportunity',
      input: { name: `Other member private view ${suffix}`, isPrivate: true },
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
    ownPrivateViewId = await createOneViewOnObject({
      objectNameSingular: 'opportunity',
      input: { name: `Own private view ${suffix}`, isPrivate: true },
    });
    sharedViewId = await createOneViewOnObject({
      objectNameSingular: 'opportunity',
      input: { name: `Shared view ${suffix}` },
    });

    const { data: layoutData } = await createOnePageLayout({
      expectToFail: false,
      input: { name: `Widgets on private views ${suffix}` },
    });

    pageLayoutId = layoutData.createPageLayout.id;

    const { data: tabData } = await createOnePageLayoutTab({
      expectToFail: false,
      input: { title: 'Private views tab', pageLayoutId },
    });

    pageLayoutTabId = tabData.createPageLayoutTab.id;

    const { data: widgetData } = await createRecordTableWidget({
      viewId: sharedViewId,
      expectToFail: false,
    });

    sharedViewWidgetId = widgetData.createPageLayoutWidget.id;
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
    await destroyOneView({ viewId: sharedViewId, expectToFail: false });
    await destroyOneView({ viewId: ownPrivateViewId, expectToFail: false });
    await destroyOneView({
      viewId: otherMemberPrivateViewId,
      expectToFail: false,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
  });

  it('should report another member private view as not found', async () => {
    const { errors } = await createRecordTableWidget({
      viewId: otherMemberPrivateViewId,
      expectToFail: true,
    });

    expectValidationError(errors, 'View not found');
  });

  it('should refuse a widget on the caller own private view', async () => {
    const { errors } = await createRecordTableWidget({
      viewId: ownPrivateViewId,
      expectToFail: true,
    });

    expectValidationError(
      errors,
      'A widget can only use a view shared with the workspace',
    );
  });

  it('should refuse pointing an existing widget at a private view', async () => {
    const { errors } = await updateOnePageLayoutWidget({
      expectToFail: true,
      input: {
        id: sharedViewWidgetId,
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: ownPrivateViewId,
        },
      },
    });

    expectValidationError(
      errors,
      'A widget can only use a view shared with the workspace',
    );
  });

  it('should refuse making a view used by a widget private', async () => {
    const { errors } = await updateOneView({
      viewId: sharedViewId,
      input: { id: sharedViewId, isPrivate: true },
      expectToFail: true,
    });

    expectValidationError(
      errors,
      'A view used by a widget cannot be made private',
    );
  });
});
