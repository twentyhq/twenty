import { randomUUID } from 'node:crypto';

import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { PageLayoutTabLayoutMode, WidgetType } from 'twenty-shared/types';

import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const GRID_POSITION = {
  layoutMode: PageLayoutTabLayoutMode.GRID as const,
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 1,
};

describe('Page layout widgets referencing private views', () => {
  const suffix = randomUUID().slice(0, 8);
  let objectMetadataId: string;
  let otherMemberPrivateViewId: string;
  let ownPrivateViewId: string;
  let sharedViewId: string;
  let pageLayoutId: string;
  let pageLayoutTabId: string;

  const createRecordTableWidget = ({
    viewId,
    expectToFail = false,
  }: {
    viewId: string;
    expectToFail?: boolean;
  }) =>
    createOnePageLayoutWidget({
      expectToFail,
      input: {
        title: 'Record table',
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

  it("reports another member's private view as missing on widget creation", async () => {
    for (const viewId of [otherMemberPrivateViewId, randomUUID()]) {
      const { errors } = await createRecordTableWidget({
        viewId,
        expectToFail: true,
      });

      expect(errors).toMatchObject([
        {
          message: `View universal identifier not found for id: ${viewId}`,
          extensions: { code: 'NOT_FOUND' },
        },
      ]);
    }
  });

  it('rejects creating a widget on a private view the caller owns', async () => {
    const { errors } = await createRecordTableWidget({
      viewId: ownPrivateViewId,
      expectToFail: true,
    });

    expect(errors).toMatchObject([
      {
        message: 'A widget can only use a view shared with the workspace',
        extensions: { code: 'BAD_USER_INPUT' },
      },
    ]);
  });

  it('rejects updating a widget to use a private view the caller owns', async () => {
    const { data } = await createRecordTableWidget({ viewId: sharedViewId });
    const id = data.createPageLayoutWidget.id;

    const { errors } = await updateOnePageLayoutWidget({
      expectToFail: true,
      input: {
        id,
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: ownPrivateViewId,
        },
      },
    });

    expect(errors).toMatchObject([
      {
        message: 'A widget can only use a view shared with the workspace',
        extensions: { code: 'BAD_USER_INPUT' },
      },
    ]);

    await destroyOnePageLayoutWidget({ input: { id } });
  });

  it('clears the optional FIELD widget reference when its new target is private to another member or missing', async () => {
    const configuration = {
      configurationType: WidgetConfigurationType.FIELD,
      fieldMetadataId: await findFieldMetadataIdByName({
        objectMetadataId,
        fieldName: 'name',
      }),
      fieldDisplayMode: FieldDisplayMode.VIEW,
    };
    const gqlFields =
      'id configuration { ... on FieldConfiguration { viewId } }';

    for (const viewId of [otherMemberPrivateViewId, randomUUID()]) {
      const { data } = await createOnePageLayoutWidget({
        input: {
          title: 'Field with a view',
          type: WidgetType.FIELD,
          pageLayoutTabId,
          objectMetadataId,
          position: GRID_POSITION,
          configuration: { ...configuration, viewId: sharedViewId },
        },
        gqlFields,
      });
      expect(data.createPageLayoutWidget.configuration).toEqual({
        viewId: sharedViewId,
      });

      const updated = await updateOnePageLayoutWidget({
        input: {
          id: data.createPageLayoutWidget.id,
          configuration: { ...configuration, viewId },
        },
        gqlFields,
      });
      expect(updated.data.updatePageLayoutWidget.configuration).toEqual({
        viewId: null,
      });
    }
  });

  it('allows the creator to make a view private after removing its last widget', async () => {
    const { data } = await createRecordTableWidget({ viewId: sharedViewId });
    const { errors } = await updateOneView({
      viewId: sharedViewId,
      input: { id: sharedViewId, isPrivate: true },
      expectToFail: true,
    });

    expect(errors).toMatchObject([
      {
        message: 'A view used by a widget cannot be made private',
        extensions: { code: 'BAD_USER_INPUT' },
      },
    ]);

    await destroyOnePageLayoutWidget({
      input: { id: data.createPageLayoutWidget.id },
    });

    const updated = await updateOneView({
      viewId: sharedViewId,
      input: { id: sharedViewId, isPrivate: true },
      gqlFields: 'id isPrivate',
      expectToFail: false,
    });
    expect(updated.data.updateView.isPrivate).toBe(true);

    await updateOneView({
      viewId: sharedViewId,
      input: { id: sharedViewId, isPrivate: false },
      expectToFail: false,
    });
  });
});
