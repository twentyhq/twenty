import { type ApolloClient } from '@apollo/client';
import { useApolloClient } from '@apollo/client/react';
import { type MockedResponse } from '@apollo/client/testing';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { expect, fn, waitFor, within } from 'storybook/test';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { CatalogDecorator, type CatalogStory } from 'twenty-ui/testing';
import { themeCssVariables } from 'twenty-ui/theme';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { ApolloCoreClientContext } from '@/object-metadata/contexts/ApolloCoreClientContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { PageLayoutContentProvider } from '@/page-layout/contexts/PageLayoutContentContext';
import { PageLayoutWidgetViewportContext } from '@/page-layout/contexts/PageLayoutWidgetViewportContext';
import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  SidePanelPages,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { WidgetRenderer } from '@/page-layout/widgets/components/WidgetRenderer';

import { generateGroupByAggregateQuery } from '@/object-record/record-aggregate/utils/generateGroupByAggregateQuery';
import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutDraggingWidgetIdComponentState } from '@/page-layout/states/pageLayoutDraggingWidgetIdComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { type TabPresentation } from '@/page-layout/types/TabPresentation';
import { makeWidget } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { WidgetComponentInstanceContext } from '@/page-layout/widgets/states/contexts/WidgetComponentInstanceContext';
import { widgetCardHoveredComponentFamilyState } from '@/page-layout/widgets/states/widgetCardHoveredComponentFamilyState';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import {
  AggregateOperations,
  AxisNameDisplay,
  BarChartLayout,
  FieldDisplayMode,
  FindOneFrontComponentDocument,
  GraphOrderBy,
  PageLayoutFilterType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  PageLayoutWidgetVerticalListHeightBehavior,
  WidgetConfigurationType,
  WidgetType,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { ChipGeneratorsDecorator } from '~/testing/decorators/ChipGeneratorsDecorator';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow(
  StandardObjectNameSingular.Company,
);
const idField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: companyObjectMetadataItem,
  fieldName: 'id',
});
const createdAtField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: companyObjectMetadataItem,
  fieldName: 'createdAt',
});
const accountOwnerField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: companyObjectMetadataItem,
  fieldName: 'accountOwner',
});
const companyPeopleField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: companyObjectMetadataItem,
  fieldName: 'people',
});

const TEST_RECORD_ID = 'test-record-123';
const TEST_PERSON_RECORD_ID = 'test-person-456';

const WIDGET_ID_NUMBER_CHART = 'widget-number-chart';
const WIDGET_ID_BAR_CHART = 'widget-bar-chart';
const WIDGET_ID_SMALL = 'widget-small';
const WIDGET_ID_MEDIUM = 'widget-medium';
const WIDGET_ID_LARGE = 'widget-large';
const WIDGET_ID_WIDE = 'widget-wide';
const WIDGET_ID_TALL = 'widget-tall';
const WIDGET_ID_MANY_TO_ONE_RELATION = 'widget-relation-field';
const WIDGET_ID_ONE_TO_MANY_RELATION = 'widget-one-to-many-relation-field';
const WIDGET_ID_CATALOG = 'catalog-widget';
const WIDGET_ID_FRONT_COMPONENT = 'widget-front-component';
const FRONT_COMPONENT_ID = 'loading-front-component';
const TAB_ID_OVERVIEW = 'tab-overview';
const SIDE_PANEL_INSTANCE_ID = 'widget-side-panel';

const mockPersonRecord: ObjectRecord = {
  __typename: 'Person',
  id: TEST_PERSON_RECORD_ID,
  name: {
    __typename: 'FullName',
    firstName: 'Jane',
    lastName: 'Smith',
  },
};

const mockCompanyRecord: ObjectRecord = {
  __typename: 'Company',
  id: TEST_RECORD_ID,
  name: 'Acme Corporation',
  people: [
    {
      __typename: 'Person',
      id: TEST_PERSON_RECORD_ID,
      name: {
        __typename: 'FullName',
        firstName: 'Jane',
        lastName: 'Smith',
      },
    },
  ],
  accountOwner: {
    __typename: 'WorkspaceMember',
    id: '20202020-0687-4c41-b707-ed1bfca972a7',
    name: {
      __typename: 'FullName',
      firstName: 'John',
      lastName: 'Doe',
    },
    avatarUrl: '',
    userEmail: 'john.doe@acme.com',
    colorScheme: 'Light',
    locale: 'en',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    userId: '20202020-9e3b-46d4-a556-88b9ddc2b034',
  },
};

const createPageLayoutWithWidget = (
  widget: PageLayoutWidget,
  pageLayoutType: PageLayoutType = PageLayoutType.DASHBOARD,
): PageLayout => ({
  applicationId: 'application-id-mock',
  id: PAGE_LAYOUT_TEST_INSTANCE_ID,
  name: 'Mock Page Layout',
  type: pageLayoutType,
  isSystemSideEffect: false,
  isFirstTabPinned: true,
  width: PageLayoutWidth.WIDE,
  objectMetadataId: companyObjectMetadataItem.id,
  universalIdentifier: '20202020-0000-0000-0000-000000000001',
  tabs: [
    {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutTab',
      isActive: true,
      applicationId: '',
      id: TAB_ID_OVERVIEW,
      title: 'Overview',
      position: 0,
      pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      widgets: [widget],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    },
  ],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  deletedAt: null,
});

const barChartGroupByQuery = generateGroupByAggregateQuery({
  objectMetadataItem: companyObjectMetadataItem,
  aggregateOperationGqlFields: ['totalCount'],
});

const graphqlMocks: MockedResponse[] = [
  {
    request: {
      query: FindOneFrontComponentDocument,
      variables: { id: FRONT_COMPONENT_ID },
    },
    delay: Infinity,
  },
  {
    request: {
      query: barChartGroupByQuery,
      variables: {
        groupBy: [
          {
            createdAt: {
              granularity: 'DAY',
            },
          },
        ],
      },
    },
    result: {
      data: {
        companiesGroupBy: [
          {
            groupByDimensionValues: ['2024-01-15T00:00:00.000Z'],
            totalCount: 12,
          },
          {
            groupByDimensionValues: ['2024-02-15T00:00:00.000Z'],
            totalCount: 18,
          },
          {
            groupByDimensionValues: ['2024-03-15T00:00:00.000Z'],
            totalCount: 25,
          },
          {
            groupByDimensionValues: ['2024-04-15T00:00:00.000Z'],
            totalCount: 15,
          },
          {
            groupByDimensionValues: ['2024-05-15T00:00:00.000Z'],
            totalCount: 22,
          },
          {
            groupByDimensionValues: ['2024-06-15T00:00:00.000Z'],
            totalCount: 30,
          },
        ],
      },
    },
  },
];

const CoreClientProviderWrapper = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const apolloClient = useApolloClient() as ApolloClient;

  return (
    <ApolloCoreClientContext.Provider value={apolloClient}>
      {children}
    </ApolloCoreClientContext.Provider>
  );
};

const JestMetadataAndApolloMocksWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: graphqlMocks,
});

const meta: Meta<typeof WidgetRenderer> = {
  title: 'Modules/PageLayout/Widgets/WidgetRenderer',
  component: WidgetRenderer,
  decorators: [
    ChipGeneratorsDecorator,
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: {
    layout: 'centered',
  },
};

export default meta;
type Story = StoryObj<typeof WidgetRenderer>;

const FRONT_COMPONENT_WIDGET: PageLayoutWidget = {
  ...makeWidget(WIDGET_ID_FRONT_COMPONENT, 0, TAB_ID_OVERVIEW),
  type: WidgetType.FRONT_COMPONENT,
  title: 'App',
  configuration: {
    __typename: 'FrontComponentConfiguration',
    configurationType: WidgetConfigurationType.FRONT_COMPONENT,
    frontComponentId: FRONT_COMPONENT_ID,
  },
};

const FULL_HEIGHT_FRONT_COMPONENT_WIDGET: PageLayoutWidget = {
  ...FRONT_COMPONENT_WIDGET,
  position: {
    __typename: 'PageLayoutWidgetVerticalListPosition',
    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
    index: 0,
    heightBehavior: PageLayoutWidgetVerticalListHeightBehavior.TAB_VIEWPORT,
  },
};

const NUMBER_CHART_WIDGET: PageLayoutWidget = {
  ...makeWidget(WIDGET_ID_NUMBER_CHART, 0, TAB_ID_OVERVIEW),
  type: WidgetType.GRAPH,
  title: 'Sales Pipeline',
  objectMetadataId: companyObjectMetadataItem.id,
  configuration: {
    __typename: 'AggregateChartConfiguration',
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateOperation: AggregateOperations.COUNT,
    aggregateFieldMetadataId: idField.id,
    displayDataLabel: true,
  },
};

const renderWidgetOnPage = ({
  widget,
  pageLayoutType,
  presentation,
  isInEditMode = false,
  fillsViewport = false,
  layoutMode = PageLayoutTabLayoutMode.VERTICAL_LIST,
  filters,
}: {
  widget: PageLayoutWidget;
  pageLayoutType: PageLayoutType;
  presentation: TabPresentation;
  isInEditMode?: boolean;
  fillsViewport?: boolean;
  layoutMode?: PageLayoutTabLayoutMode;
  filters?: PageLayout['filters'];
}): Story['render'] => {
  return () => {
    const pageLayoutData = {
      ...createPageLayoutWithWidget(widget, pageLayoutType),
      filters,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      isInEditMode,
    );

    return (
      <div style={{ width: 400, height: 240 }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <PageLayoutContentProvider
                value={{
                  layoutMode,
                  presentation,
                  tabId: TAB_ID_OVERVIEW,
                }}
              >
                <PageLayoutWidgetViewportContext.Provider value={fillsViewport}>
                  <WidgetRenderer widget={widget} />
                </PageLayoutWidgetViewportContext.Provider>
              </PageLayoutContentProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  };
};

const expectLoadingFrontComponentFrame = async ({
  canvasElement,
  outerFrame,
}: {
  canvasElement: HTMLElement;
  outerFrame: boolean;
}) => {
  const card = await within(canvasElement).findByTestId(
    WIDGET_ID_FRONT_COMPONENT,
  );

  await waitFor(() =>
    expect(card.querySelector('[aria-busy="true"]')).toBeVisible(),
  );

  const loadingIndicator = card.querySelector('[aria-busy="true"]');
  const containerStyles: CSSStyleDeclaration[] = [];

  for (
    let container = loadingIndicator?.parentElement;
    isDefined(container) && container !== card;
    container = container.parentElement
  ) {
    containerStyles.push(getComputedStyle(container));
  }

  expect(getComputedStyle(card).borderWidth).toBe(outerFrame ? '1px' : '0px');
  expect(getComputedStyle(card).borderRadius === '0px').toBe(!outerFrame);
  expect(containerStyles.some((style) => style.borderWidth !== '0px')).toBe(
    false,
  );
  expect(containerStyles.some((style) => style.borderRadius !== '0px')).toBe(
    false,
  );
};

const expectFrontComponentZoomRouting = async ({
  canvasElement,
  shouldPreventPageZoom,
}: {
  canvasElement: HTMLElement;
  shouldPreventPageZoom: boolean;
}) => {
  const card = await within(canvasElement).findByTestId(
    WIDGET_ID_FRONT_COMPONENT,
  );
  const frontComponentContainer = card.querySelector<HTMLElement>(
    ':scope > div:last-child > div',
  );

  assertIsDefinedOrThrow(frontComponentContainer);

  const eventTarget = canvasElement.ownerDocument.createElement('div');
  const handleWheel = fn();

  eventTarget.addEventListener('wheel', handleWheel);
  frontComponentContainer.append(eventTarget);

  try {
    for (const modifier of [
      { ctrlKey: true },
      { ctrlKey: true, metaKey: true },
    ]) {
      const zoomEvent = new WheelEvent('wheel', {
        ...modifier,
        bubbles: true,
        cancelable: true,
        deltaY: -100,
      });

      eventTarget.dispatchEvent(zoomEvent);

      expect(zoomEvent.defaultPrevented).toBe(shouldPreventPageZoom);
      expect(handleWheel).toHaveBeenLastCalledWith(zoomEvent);
    }

    for (const modifier of [{}, { metaKey: true }]) {
      const scrollEvent = new WheelEvent('wheel', {
        ...modifier,
        bubbles: true,
        cancelable: true,
        deltaY: 100,
      });

      eventTarget.dispatchEvent(scrollEvent);

      expect(scrollEvent.defaultPrevented).toBe(false);
      expect(handleWheel).toHaveBeenLastCalledWith(scrollEvent);
    }

    expect(handleWheel).toHaveBeenCalledTimes(4);

    const outsideZoomEvent = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      deltaY: -100,
    });

    canvasElement.dispatchEvent(outsideZoomEvent);

    expect(outsideZoomEvent.defaultPrevented).toBe(false);
  } finally {
    eventTarget.removeEventListener('wheel', handleWheel);
    eventTarget.remove();
  }
};

export const StandaloneFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.STANDALONE_PAGE,
    presentation: 'solo',
  }),
  play: async ({ canvasElement }) => {
    const card = await within(canvasElement).findByTestId(
      WIDGET_ID_FRONT_COMPONENT,
    );

    expect(card.querySelector('[aria-busy="true"]')).toBeNull();

    for (const element of [card, ...card.querySelectorAll('*')]) {
      const style = getComputedStyle(element);

      expect(style.borderWidth).toBe('0px');
      expect(style.borderRadius).toBe('0px');
      expect(style.padding).toBe('0px');
    }

    await expectFrontComponentZoomRouting({
      canvasElement,
      shouldPreventPageZoom: true,
    });
  },
};

export const StackedFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.STANDALONE_PAGE,
    presentation: 'stack',
  }),
  play: async ({ canvasElement }) => {
    await expectLoadingFrontComponentFrame({
      canvasElement,
      outerFrame: true,
    });

    await expectFrontComponentZoomRouting({
      canvasElement,
      shouldPreventPageZoom: false,
    });
  },
};

export const DashboardFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.DASHBOARD,
    presentation: 'solo',
  }),
  play: StackedFrontComponentLoading.play,
};

export const EditingFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FULL_HEIGHT_FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.DASHBOARD,
    presentation: 'solo',
    isInEditMode: true,
    fillsViewport: true,
  }),
  play: StackedFrontComponentLoading.play,
};

export const RecordFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.RECORD_PAGE,
    presentation: 'solo',
  }),
  play: async ({ canvasElement }) => {
    await expectLoadingFrontComponentFrame({
      canvasElement,
      outerFrame: false,
    });

    await expectFrontComponentZoomRouting({
      canvasElement,
      shouldPreventPageZoom: false,
    });
  },
};

export const FullHeightFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FULL_HEIGHT_FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.RECORD_PAGE,
    presentation: 'stack',
    fillsViewport: true,
  }),
  play: async ({ canvasElement }) => {
    await expectLoadingFrontComponentFrame({
      canvasElement,
      outerFrame: false,
    });
    await expectFrontComponentZoomRouting({
      canvasElement,
      shouldPreventPageZoom: true,
    });
  },
};

export const LegacyCanvasFrontComponentLoading: Story = {
  render: renderWidgetOnPage({
    widget: FRONT_COMPONENT_WIDGET,
    pageLayoutType: PageLayoutType.RECORD_PAGE,
    presentation: 'solo',
    layoutMode: PageLayoutTabLayoutMode.CANVAS,
    fillsViewport: true,
  }),
  play: FullHeightFrontComponentLoading.play,
};

export const StandaloneChart: Story = {
  render: renderWidgetOnPage({
    widget: NUMBER_CHART_WIDGET,
    pageLayoutType: PageLayoutType.STANDALONE_PAGE,
    presentation: 'solo',
  }),
  play: async ({ canvasElement }) => {
    const card = await within(canvasElement).findByTestId(
      WIDGET_ID_NUMBER_CHART,
    );

    expect(getComputedStyle(card).borderWidth).toBe('0px');
    expect(getComputedStyle(card).borderRadius).toBe('0px');
  },
};

export const HighlightedByDashboardDateFilter: Story = {
  beforeEach: () => {
    jotaiStore.set(
      dashboardDateFilterEditingIdComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      'reporting-period',
    );
    jotaiStore.set(isSidePanelOpenedState.atom, true);
    jotaiStore.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.DashboardDateFilterSettings,
        pageTitle: 'Reporting period',
        pageIcon: IconCalendarEvent,
        pageId: 'dashboard-date-filter-settings',
        pageLayoutSidePanelTarget: {
          pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
          targetRecordIdentifier: {
            id: 'dashboard-record',
            targetObjectNameSingular: 'dashboard',
          },
        },
      },
    ]);

    return () => {
      jotaiStore.set(isSidePanelOpenedState.atom, false);
      jotaiStore.set(sidePanelNavigationStackState.atom, []);
    };
  },
  render: renderWidgetOnPage({
    widget: NUMBER_CHART_WIDGET,
    pageLayoutType: PageLayoutType.DASHBOARD,
    presentation: 'solo',
    isInEditMode: true,
    filters: [
      {
        id: 'reporting-period',
        type: PageLayoutFilterType.DATE,
        label: 'Reporting period',
        position: 0,
        bindings: [
          {
            id: 'reporting-period-binding',
            pageLayoutWidgetId: WIDGET_ID_NUMBER_CHART,
            fieldMetadataId: createdAtField.id,
          },
        ],
      },
    ],
  }),
  play: async ({ canvasElement }) => {
    const card = await within(canvasElement).findByTestId(
      WIDGET_ID_NUMBER_CHART,
    );
    const accentProbe = canvasElement.ownerDocument.createElement('span');
    accentProbe.style.color = themeCssVariables.accent.accent9;
    canvasElement.append(accentProbe);

    await waitFor(() =>
      expect(getComputedStyle(card).borderTopColor).toBe(
        getComputedStyle(accentProbe).color,
      ),
    );
  },
};

export const WithNumberChart: Story = {
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_NUMBER_CHART,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Sales Pipeline',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '300px', height: '100px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_NUMBER_CHART,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const WithBarChart: Story = {
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_BAR_CHART,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Monthly Trends',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 5,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'BarChartConfiguration',
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.VERTICAL,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        primaryAxisGroupByFieldMetadataId: createdAtField.id,
        primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
        axisNameDisplay: AxisNameDisplay.BOTH,
        displayDataLabel: false,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '300px', height: '500px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_BAR_CHART,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const SmallWidget: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Simulates a 2x2 grid cell widget',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_SMALL,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Small Widget (2x2 grid)',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 2,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '300px', height: '100px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_SMALL,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const MediumWidget: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Simulates a 4x3 grid cell widget',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_MEDIUM,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Medium Widget (4x3 grid)',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 3,
        columnSpan: 4,
      },
      configuration: {
        __typename: 'BarChartConfiguration',
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.VERTICAL,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        primaryAxisGroupByFieldMetadataId: createdAtField.id,
        primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
        axisNameDisplay: AxisNameDisplay.BOTH,
        displayDataLabel: false,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '400px', height: '250px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_MEDIUM,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const LargeWidget: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Simulates a 6x4 grid cell widget',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_LARGE,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Large Widget (6x4 grid)',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 4,
        columnSpan: 6,
      },
      configuration: {
        __typename: 'BarChartConfiguration',
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.VERTICAL,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        primaryAxisGroupByFieldMetadataId: createdAtField.id,
        primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
        axisNameDisplay: AxisNameDisplay.BOTH,
        displayDataLabel: false,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '600px', height: '400px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_LARGE,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const WideWidget: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Simulates a wide 8x2 grid cell widget',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_WIDE,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Wide Widget (8x2 grid)',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 8,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '800px', height: '200px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_WIDE,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const TallWidget: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Simulates a tall 3x6 grid cell widget',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_TALL,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Tall Widget (3x6 grid)',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 6,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'BarChartConfiguration',
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.VERTICAL,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        primaryAxisGroupByFieldMetadataId: createdAtField.id,
        primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
        axisNameDisplay: AxisNameDisplay.BOTH,
        displayDataLabel: false,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(widget);
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '300px', height: '500px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.DASHBOARD,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_TALL,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const WithManyToOneRelationFieldWidget: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A MANY_TO_ONE relation field widget in readonly mode displaying the Account Owner relation.',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_MANY_TO_ONE_RELATION,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.FIELD,
      title: 'Account Owner',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 1,
        columnSpan: 2,
      },
      configuration: {
        __typename: 'FieldConfiguration',
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: accountOwnerField.id,
        fieldDisplayMode: FieldDisplayMode.FIELD,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(
      widget,
      PageLayoutType.RECORD_PAGE,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      false,
    );
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(TEST_RECORD_ID),
      mockCompanyRecord,
    );
    if (
      mockCompanyRecord.accountOwner !== null &&
      mockCompanyRecord.accountOwner !== undefined
    ) {
      jotaiStore.set(
        recordStoreFamilyState.atomFamily(
          (mockCompanyRecord.accountOwner as ObjectRecord).id,
        ),
        mockCompanyRecord.accountOwner,
      );
    }

    return (
      <div style={{ width: '400px', padding: '20px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.RECORD_PAGE,
                  targetRecordIdentifier: {
                    id: TEST_RECORD_ID,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_MANY_TO_ONE_RELATION,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const WithOneToManyRelationFieldWidget: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A ONE_TO_MANY relation field widget in readonly mode displaying the People relation.',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_ONE_TO_MANY_RELATION,
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.FIELD,
      title: 'People',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 1,
        columnSpan: 2,
      },
      configuration: {
        __typename: 'FieldConfiguration',
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: companyPeopleField.id,
        fieldDisplayMode: FieldDisplayMode.FIELD,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(
      widget,
      PageLayoutType.RECORD_PAGE,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      false,
    );
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(TEST_RECORD_ID),
      mockCompanyRecord,
    );
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(TEST_PERSON_RECORD_ID),
      mockPersonRecord,
    );

    return (
      <div style={{ width: '400px', padding: '20px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.RECORD_PAGE,
                  targetRecordIdentifier: {
                    id: TEST_RECORD_ID,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_ONE_TO_MANY_RELATION,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

const ONE_TO_MANY_RELATION_FIELD_WIDGET: PageLayoutWidget = {
  isSystemSideEffect: false,
  universalIdentifier: 'universal-identifier-mock',
  __typename: 'PageLayoutWidget',
  applicationId: '',
  isActive: true,
  id: WIDGET_ID_ONE_TO_MANY_RELATION,
  pageLayoutTabId: TAB_ID_OVERVIEW,
  type: WidgetType.FIELD,
  title: 'People',
  objectMetadataId: companyObjectMetadataItem.id,
  position: {
    layoutMode: PageLayoutTabLayoutMode.GRID,
    __typename: 'PageLayoutWidgetGridPosition',
    row: 0,
    column: 0,
    rowSpan: 1,
    columnSpan: 2,
  },
  configuration: {
    __typename: 'FieldConfiguration',
    configurationType: WidgetConfigurationType.FIELD,
    fieldMetadataId: companyPeopleField.id,
    fieldDisplayMode: FieldDisplayMode.FIELD,
  },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  deletedAt: null,
};

export const OneToManyRelationFieldWidgetWithSeeAllButton: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A solo ONE_TO_MANY relation field widget with visible header actions and a well-formed "See all" link.',
      },
    },
  },
  args: { widget: ONE_TO_MANY_RELATION_FIELD_WIDGET },
  render: ({ widget }) => {
    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(
      widget,
      PageLayoutType.RECORD_PAGE,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      false,
    );
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(TEST_RECORD_ID),
      mockCompanyRecord,
    );
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(TEST_PERSON_RECORD_ID),
      mockPersonRecord,
    );
    jotaiStore.set(
      widgetCardHoveredComponentFamilyState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
        familyKey: WIDGET_ID_ONE_TO_MANY_RELATION,
      }),
      true,
    );

    return (
      <div style={{ width: '400px', padding: '20px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.RECORD_PAGE,
                  targetRecordIdentifier: {
                    id: TEST_RECORD_ID,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
                    presentation: 'solo',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_ONE_TO_MANY_RELATION,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const header = canvasElement.querySelector('.widget-card-header');

    expect(header).not.toBeNull();

    if (!(header instanceof HTMLElement)) {
      throw new Error('Widget header not found');
    }

    const headerCanvas = within(header);

    expect(headerCanvas.getByText('People')).toBeVisible();
    expect(
      headerCanvas.getByRole('button', { name: 'Edit relation' }),
    ).toBeVisible();

    const seeAllLink = await canvas.findByRole('link', {
      name: /See all .* linked to this record/,
    });

    expect(seeAllLink).toBeVisible();

    expect(seeAllLink).toHaveAttribute('href');
    const href = seeAllLink.getAttribute('href');
    expect(href).toContain('/objects/people');
    expect(href).toContain('filter');
  },
};

export const UnavailableRelationTableView: Story = {
  args: {
    widget: {
      ...ONE_TO_MANY_RELATION_FIELD_WIDGET,
      configuration: {
        __typename: 'FieldConfiguration',
        configurationType: WidgetConfigurationType.FIELD,
        fieldMetadataId: companyPeopleField.id,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        viewId: 'unavailable-view-id',
      },
    },
  },
  render: OneToManyRelationFieldWidgetWithSeeAllButton.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('View unavailable')).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Edit relation' }),
    ).not.toBeInTheDocument();
  },
};

export const OnMobile: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
    docs: {
      description: {
        story: 'Widget on mobile viewport should use the flush variant.',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: 'widget-mobile',
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Mobile Widget',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const pageLayoutData = createPageLayoutWithWidget(
      widget,
      PageLayoutType.RECORD_PAGE,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );

    return (
      <div style={{ width: '100%', padding: '20px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: PageLayoutType.RECORD_PAGE,
                  targetRecordIdentifier: {
                    id: TEST_RECORD_ID,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    presentation: 'stack',
                    tabId: TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: 'widget-mobile',
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const InSidePanel: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Widget in side panel should use the flush variant.',
      },
    },
  },
  render: () => {
    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: 'widget-side-panel',
      pageLayoutTabId: TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Side Panel Widget',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);
    const sidePanelPageLayoutData = createPageLayoutWithWidget(
      widget,
      PageLayoutType.RECORD_PAGE,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      sidePanelPageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      sidePanelPageLayoutData,
    );

    return (
      <div style={{ width: '400px', padding: '20px' }}>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <WorkspaceSurfaceContext.Provider
              value={{
                type: 'side-panel',
                instanceId: SIDE_PANEL_INSTANCE_ID,
                ownsRouteLocation: false,
              }}
            >
              <PageLayoutTestWrapper store={jotaiStore}>
                <LayoutRenderingProvider
                  value={{
                    layoutType: PageLayoutType.RECORD_PAGE,
                    targetRecordIdentifier: {
                      id: TEST_RECORD_ID,
                      targetObjectNameSingular:
                        companyObjectMetadataItem.nameSingular,
                    },
                  }}
                >
                  <PageLayoutContentProvider
                    value={{
                      layoutMode: PageLayoutTabLayoutMode.GRID,
                      presentation: 'stack',
                      tabId: TAB_ID_OVERVIEW,
                    }}
                  >
                    <WidgetComponentInstanceContext.Provider
                      value={{
                        instanceId: SIDE_PANEL_INSTANCE_ID,
                      }}
                    >
                      <WidgetRenderer widget={widget} />
                    </WidgetComponentInstanceContext.Provider>
                  </PageLayoutContentProvider>
                </LayoutRenderingProvider>
              </PageLayoutTestWrapper>
            </WorkspaceSurfaceContext.Provider>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
};

export const Catalog: CatalogStory<Story, typeof WidgetRenderer> = {
  parameters: {
    catalog: {
      dimensions: [
        {
          name: 'state',
          values: ['default', 'hover', 'selected', 'dragging', 'read'],
          props: (state: string) => ({ catalogState: state }) as any,
          labels: (state: string) => {
            const labelMap: Record<string, string> = {
              default: 'Default',
              hover: 'Hover',
              selected: 'Selected',
              dragging: 'Dragging',
              read: 'Read',
            };
            return labelMap[state] ?? state;
          },
        },
        {
          name: 'variant',
          values: [
            'record-page',
            'side-column',
            'record-page-restricted',
            'dashboard',
            'dashboard-restricted',
          ],
          props: (variant: string) => ({ catalogVariant: variant }) as any,
          labels: (variant: string) => {
            const labelMap: Record<string, string> = {
              'record-page': 'Record page > Default',
              'side-column': 'Record page > Side column',
              'record-page-restricted': 'Record page - content restriction',
              dashboard: 'Dashboard',
              'dashboard-restricted': 'Dashboard - content restriction',
            };
            return labelMap[variant] ?? variant;
          },
        },
      ],
      options: {
        elementContainer: {
          width: 300,
        },
      },
    },
    pseudo: {
      hover: ['.hover-state *'],
    },
  },
  render: (args) => {
    const state = (args as any).catalogState || 'default';
    const scenarioKey = (args as any).catalogVariant || 'record-page';

    const isRestricted = scenarioKey.includes('-restricted');
    const scenario = scenarioKey.replace('-restricted', '');

    const isInEditMode = state !== 'read';

    const pageLayoutType =
      scenario === 'dashboard'
        ? PageLayoutType.DASHBOARD
        : PageLayoutType.RECORD_PAGE;

    const layoutMode =
      scenario === 'dashboard'
        ? PageLayoutTabLayoutMode.GRID
        : PageLayoutTabLayoutMode.VERTICAL_LIST;

    const widget: PageLayoutWidget = {
      isSystemSideEffect: false,
      universalIdentifier: 'universal-identifier-mock',
      __typename: 'PageLayoutWidget',
      applicationId: '',
      isActive: true,
      id: WIDGET_ID_CATALOG,
      pageLayoutTabId:
        scenario === 'side-column' ? 'pinned-tab' : TAB_ID_OVERVIEW,
      type: WidgetType.GRAPH,
      title: 'Widget name',
      objectMetadataId: companyObjectMetadataItem.id,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        __typename: 'PageLayoutWidgetGridPosition',
        row: 0,
        column: 0,
        rowSpan: 2,
        columnSpan: 3,
      },
      configuration: {
        __typename: 'AggregateChartConfiguration',
        configurationType: WidgetConfigurationType.AGGREGATE_CHART,
        aggregateOperation: AggregateOperations.COUNT,
        aggregateFieldMetadataId: idField.id,
        displayDataLabel: true,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    jotaiStore.set(isMinimalMetadataReadyState.atom, true);

    if (state === 'hover') {
      jotaiStore.set(
        widgetCardHoveredComponentFamilyState.atomFamily({
          instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
          familyKey: widget.id,
        }),
        true,
      );
    }

    if (state === 'selected') {
      jotaiStore.set(
        pageLayoutEditingWidgetIdComponentState.atomFamily({
          instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
        }),
        widget.id,
      );
    }

    if (state === 'dragging') {
      jotaiStore.set(
        pageLayoutDraggingWidgetIdComponentState.atomFamily({
          instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
        }),
        widget.id,
      );
    }

    if (isRestricted === true) {
      jotaiStore.set(currentUserWorkspaceState.atom, {
        permissionFlags: [],
        twoFactorAuthenticationMethodSummary: null,
        objectRecordsPermissions: [
          {
            objectMetadataId: companyObjectMetadataItem.id,
            canCreateAllRecords: false,
            canReadAllRecords: false,
            canUpdateAllRecords: false,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
            unreadableFields: [],
            uneditableFields: [],
          },
        ],
      });
    } else {
      jotaiStore.set(currentUserWorkspaceState.atom, {
        permissionFlags: [],
        twoFactorAuthenticationMethodSummary: null,
        objectRecordsPermissions: [
          {
            objectMetadataId: companyObjectMetadataItem.id,
            canCreateAllRecords: true,
            canReadAllRecords: true,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: true,
            canDestroyAllRecords: true,
            unreadableFields: [],
            uneditableFields: [],
          },
        ],
      });
    }

    const pageLayoutData: PageLayout = {
      id: PAGE_LAYOUT_TEST_INSTANCE_ID,
      applicationId: 'application-id-mock',
      name: 'Mock Page Layout',
      type: pageLayoutType,
      isSystemSideEffect: false,
      isFirstTabPinned: true,
      width: PageLayoutWidth.WIDE,
      objectMetadataId: companyObjectMetadataItem.id,
      universalIdentifier: '20202020-0000-0000-0000-000000000001',
      tabs:
        scenario === 'side-column'
          ? [
              {
                isSystemSideEffect: false,
                universalIdentifier: 'universal-identifier-mock',
                __typename: 'PageLayoutTab',
                isActive: true,
                applicationId: '',
                id: 'pinned-tab',
                title: 'Pinned Tab',
                position: 0,
                pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
                widgets: [widget],
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
                deletedAt: null,
              },
              {
                __typename: 'PageLayoutTab',
                isActive: true,
                applicationId: '',
                universalIdentifier: 'universal-identifier-mock',
                isSystemSideEffect: false,
                id: 'other-tab',
                title: 'Other Tab',
                position: 1,
                pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
                widgets: [],
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
                deletedAt: null,
              },
            ]
          : [
              {
                __typename: 'PageLayoutTab',
                isActive: true,
                applicationId: '',
                universalIdentifier: 'universal-identifier-mock',
                isSystemSideEffect: false,
                id: TAB_ID_OVERVIEW,
                title: 'Overview',
                position: 0,
                pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
                widgets: [widget],
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z',
                deletedAt: null,
              },
            ],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
    };

    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      pageLayoutData,
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      isInEditMode,
    );

    const containerClassName = state === 'hover' ? 'hover-state' : '';

    return (
      <div
        style={{ width: '300px', height: '200px' }}
        className={containerClassName}
      >
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <PageLayoutTestWrapper store={jotaiStore}>
              <LayoutRenderingProvider
                value={{
                  layoutType: pageLayoutType,
                  targetRecordIdentifier: {
                    id: companyObjectMetadataItem.id,
                    targetObjectNameSingular:
                      companyObjectMetadataItem.nameSingular,
                  },
                }}
              >
                <PageLayoutContentProvider
                  value={{
                    layoutMode,
                    presentation: 'stack',
                    tabId:
                      scenario === 'side-column'
                        ? 'pinned-tab'
                        : TAB_ID_OVERVIEW,
                  }}
                >
                  <WidgetComponentInstanceContext.Provider
                    value={{
                      instanceId: WIDGET_ID_CATALOG,
                    }}
                  >
                    <WidgetRenderer widget={widget} />
                  </WidgetComponentInstanceContext.Provider>
                </PageLayoutContentProvider>
              </LayoutRenderingProvider>
            </PageLayoutTestWrapper>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </div>
    );
  },
  decorators: [CatalogDecorator],
};
