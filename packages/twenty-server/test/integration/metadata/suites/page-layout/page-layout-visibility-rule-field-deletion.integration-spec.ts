import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { destroyOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/destroy-one-page-layout-tab.util';
import { findPageLayoutTabs } from 'test/integration/metadata/suites/page-layout-tab/utils/find-page-layout-tabs.util';
import { findPageLayoutWidgets } from 'test/integration/metadata/suites/page-layout-widget/utils/find-page-layout-widgets.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { findPageLayouts } from 'test/integration/metadata/suites/page-layout/utils/find-page-layouts.util';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  FieldMetadataType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

const TAB_GQL_FIELDS = `
  id
  pageLayoutId
  conditionalAvailability
`;

const WIDGET_GQL_FIELDS = `
  id
  pageLayoutTabId
  conditionalAvailability
`;

const buildRuleReadingField = (
  fieldUniversalIdentifier: string,
): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'FIELD', record: 'currentRecord', fieldUniversalIdentifier },
  right: { type: 'LITERAL', value: 1000 },
});

describe('Visibility rules reading a deleted field', () => {
  let recordPageLayoutId: string;
  let recordPageLayoutObjectMetadataId: string;
  let seededWidgetId: string;
  let seededWidgetTabId: string;
  let seededWidgetOwnRule: ConditionalEvaluationNode | null;
  let createdTabId: string | undefined;

  beforeAll(async () => {
    const { data: layoutsData } = await findPageLayouts({
      expectToFail: false,
      input: undefined,
    });

    const recordPageLayout = layoutsData.getPageLayouts.find(
      (layout) => layout.type === PageLayoutType.RECORD_PAGE,
    );

    assertIsDefinedOrThrow(recordPageLayout?.objectMetadataId);

    recordPageLayoutId = recordPageLayout.id;
    recordPageLayoutObjectMetadataId = recordPageLayout.objectMetadataId;

    const { data: tabsData } = await findPageLayoutTabs({
      expectToFail: false,
      input: { pageLayoutId: recordPageLayoutId },
      gqlFields: TAB_GQL_FIELDS,
    });

    seededWidgetTabId = tabsData.getPageLayoutTabs[0].id;

    const { data: widgetsData } = await findPageLayoutWidgets({
      expectToFail: false,
      input: { pageLayoutTabId: seededWidgetTabId },
      gqlFields: WIDGET_GQL_FIELDS,
    });

    const seededWidget = widgetsData.getPageLayoutWidgets[0];

    seededWidgetId = seededWidget.id;
    seededWidgetOwnRule = seededWidget.conditionalAvailability ?? null;
  });

  afterAll(async () => {
    await updateOnePageLayoutWidget({
      expectToFail: false,
      input: {
        id: seededWidgetId,
        conditionalAvailability: seededWidgetOwnRule,
      },
      gqlFields: WIDGET_GQL_FIELDS,
    });

    if (isDefined(createdTabId)) {
      await destroyOnePageLayoutTab({
        expectToFail: false,
        input: { id: createdTabId },
      });
    }
  });

  it('clears tab rules and widget overrides that read the field', async () => {
    const {
      data: { createOneField: employeesField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId: recordPageLayoutObjectMetadataId,
        name: 'visibilityRuleEmployees',
        label: 'Visibility rule employees',
        type: FieldMetadataType.NUMBER,
        isLabelSyncedWithName: false,
      },
      gqlFields: `
        id
        universalIdentifier
      `,
    });

    const ruleReadingEmployees = buildRuleReadingField(
      employeesField.universalIdentifier,
    );

    const { data: createdTabData } = await createOnePageLayoutTab({
      expectToFail: false,
      input: {
        title: 'Large companies',
        pageLayoutId: recordPageLayoutId,
        layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
        conditionalAvailability: ruleReadingEmployees,
      },
      gqlFields: TAB_GQL_FIELDS,
    });

    createdTabId = createdTabData.createPageLayoutTab.id;

    const { data: overriddenWidgetData } = await updateOnePageLayoutWidget({
      expectToFail: false,
      input: {
        id: seededWidgetId,
        conditionalAvailability: ruleReadingEmployees,
      },
      gqlFields: WIDGET_GQL_FIELDS,
    });

    expect(
      overriddenWidgetData.updatePageLayoutWidget.conditionalAvailability,
    ).toEqual(ruleReadingEmployees);

    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: employeesField.id },
    });

    const { data: tabsData } = await findPageLayoutTabs({
      expectToFail: false,
      input: { pageLayoutId: recordPageLayoutId },
      gqlFields: TAB_GQL_FIELDS,
    });

    expect(
      tabsData.getPageLayoutTabs.find((tab) => tab.id === createdTabId)
        ?.conditionalAvailability,
    ).toBeNull();

    const { data: widgetsData } = await findPageLayoutWidgets({
      expectToFail: false,
      input: { pageLayoutTabId: seededWidgetTabId },
      gqlFields: WIDGET_GQL_FIELDS,
    });

    expect(
      widgetsData.getPageLayoutWidgets.find(
        (widget) => widget.id === seededWidgetId,
      )?.conditionalAvailability ?? null,
    ).toEqual(seededWidgetOwnRule);
  });
});
