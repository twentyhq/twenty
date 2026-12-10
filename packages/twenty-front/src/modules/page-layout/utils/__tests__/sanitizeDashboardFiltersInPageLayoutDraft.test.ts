import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { sanitizeDashboardFiltersInPageLayoutDraft } from '@/page-layout/utils/sanitizeDashboardFiltersInPageLayoutDraft';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
  PageLayoutType,
} from '~/generated-metadata/graphql';
import {
  TEST_AGGREGATE_CHART_CONFIGURATION,
  TEST_FIELD_METADATA_ID_1,
  TEST_FIELD_METADATA_ID_2,
  TEST_OBJECT_METADATA_ID,
  createTestWidget,
} from '~/testing/mock-data/widget-configurations';

const CLOSE_DATE_FIELD_ID = TEST_FIELD_METADATA_ID_1;
const OTHER_OBJECT_FIELD_ID = TEST_FIELD_METADATA_ID_2;

const makeDateFilter = ({
  id,
  bindings,
}: {
  id: string;
  bindings: { widgetId: string; fieldMetadataId: string }[];
}): PageLayoutFilter => ({
  id,
  type: PageLayoutFilterType.DATE,
  label: id,
  position: 0,
  bindings: bindings.map(({ widgetId, fieldMetadataId }) => ({
    id: `${id}-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId,
  })),
});

const buildDraft = ({
  filters,
  widgetOverrides = {},
}: {
  filters: PageLayoutFilter[];
  widgetOverrides?: Partial<PageLayoutWidget>;
}): DraftPageLayout => {
  const tab: PageLayoutTab = {
    isSystemSideEffect: false,
    universalIdentifier: 'universal-identifier-mock',
    __typename: 'PageLayoutTab',
    id: 'tab-1',
    applicationId: 'test-application-id',
    title: 'Tab 1',
    position: 0,
    pageLayoutId: 'page-layout-1',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
    widgets: [createTestWidget({ id: 'pipeline-chart', ...widgetOverrides })],
  };

  return {
    id: 'page-layout-1',
    name: 'Test Page Layout',
    type: PageLayoutType.DASHBOARD,
    isFirstTabPinned: true,
    objectMetadataId: TEST_OBJECT_METADATA_ID,
    defaultTabToFocusOnMobileAndSidePanelId: null,
    tabs: [tab],
    filters,
  };
};

const fieldMetadataItemsByObjectMetadataId = new Map([
  [TEST_OBJECT_METADATA_ID, [{ id: CLOSE_DATE_FIELD_ID, isActive: true }]],
]);

const getBindings = (draft: DraftPageLayout) =>
  (draft.filters ?? []).map(({ id, bindings }) => [
    id,
    bindings.map(
      ({ pageLayoutWidgetId, fieldMetadataId }) =>
        `${pageLayoutWidgetId}:${fieldMetadataId}`,
    ),
  ]);

describe('sanitizeDashboardFiltersInPageLayoutDraft', () => {
  it('keeps a new binding to an active field of the chart object', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: CLOSE_DATE_FIELD_ID,
              },
            ],
          }),
        ],
      }),
      persistedFilters: [],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', [`pipeline-chart:${CLOSE_DATE_FIELD_ID}`]],
    ]);
  });

  it('sends a changed field of a saved binding that still fits the chart', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: CLOSE_DATE_FIELD_ID,
              },
            ],
          }),
        ],
      }),
      persistedFilters: [
        makeDateFilter({
          id: 'quarter',
          bindings: [
            {
              widgetId: 'pipeline-chart',
              fieldMetadataId: OTHER_OBJECT_FIELD_ID,
            },
          ],
        }),
      ],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', [`pipeline-chart:${CLOSE_DATE_FIELD_ID}`]],
    ]);
  });

  it('drops a new filter whose chart moved to another object', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: OTHER_OBJECT_FIELD_ID,
              },
            ],
          }),
        ],
      }),
      persistedFilters: [],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([]);
  });

  it('drops a new filter whose chart was switched to a type without dashboard filters', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: CLOSE_DATE_FIELD_ID,
              },
            ],
          }),
        ],
        widgetOverrides: { configuration: TEST_AGGREGATE_CHART_CONFIGURATION },
      }),
      persistedFilters: [],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([]);
  });

  it('sends a changed field of a saved binding on a chart type without dashboard filters', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: CLOSE_DATE_FIELD_ID,
              },
            ],
          }),
        ],
        widgetOverrides: { configuration: TEST_AGGREGATE_CHART_CONFIGURATION },
      }),
      persistedFilters: [
        makeDateFilter({
          id: 'quarter',
          bindings: [
            {
              widgetId: 'pipeline-chart',
              fieldMetadataId: OTHER_OBJECT_FIELD_ID,
            },
          ],
        }),
      ],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', [`pipeline-chart:${CLOSE_DATE_FIELD_ID}`]],
    ]);
  });

  it('drops a new filter whose only chart was deleted', () => {
    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'deleted-chart',
                fieldMetadataId: CLOSE_DATE_FIELD_ID,
              },
            ],
          }),
        ],
      }),
      persistedFilters: [],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([]);
  });

  it('removes saved bindings whose chart or tab was deleted', () => {
    const savedFilter = makeDateFilter({
      id: 'quarter',
      bindings: [
        { widgetId: 'pipeline-chart', fieldMetadataId: CLOSE_DATE_FIELD_ID },
        { widgetId: 'deleted-chart', fieldMetadataId: CLOSE_DATE_FIELD_ID },
        { widgetId: 'deleted-tab-chart', fieldMetadataId: CLOSE_DATE_FIELD_ID },
      ],
    });
    const draft = buildDraft({ filters: [savedFilter] });
    const [tab] = draft.tabs;

    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: {
        ...draft,
        tabs: [
          tab,
          {
            ...tab,
            id: 'deleted-tab',
            isActive: false,
            widgets: [createTestWidget({ id: 'deleted-tab-chart' })],
          },
        ],
      },
      persistedFilters: [savedFilter],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', [`pipeline-chart:${CLOSE_DATE_FIELD_ID}`]],
    ]);
  });

  it('keeps saved bindings and falls back to the saved one when a change no longer fits', () => {
    const savedFilter = makeDateFilter({
      id: 'period',
      bindings: [
        { widgetId: 'pipeline-chart', fieldMetadataId: OTHER_OBJECT_FIELD_ID },
      ],
    });

    const result = sanitizeDashboardFiltersInPageLayoutDraft({
      pageLayoutDraft: buildDraft({
        filters: [
          savedFilter,
          makeDateFilter({
            id: 'quarter',
            bindings: [
              {
                widgetId: 'pipeline-chart',
                fieldMetadataId: OTHER_OBJECT_FIELD_ID,
              },
            ],
          }),
        ],
      }),
      persistedFilters: [
        savedFilter,
        makeDateFilter({
          id: 'quarter',
          bindings: [
            {
              widgetId: 'pipeline-chart',
              fieldMetadataId: CLOSE_DATE_FIELD_ID,
            },
          ],
        }),
      ],
      fieldMetadataItemsByObjectMetadataId,
    });

    expect(getBindings(result)).toEqual([
      ['period', [`pipeline-chart:${OTHER_OBJECT_FIELD_ID}`]],
      ['quarter', [`pipeline-chart:${CLOSE_DATE_FIELD_ID}`]],
    ]);
  });
});
