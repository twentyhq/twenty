import { DashboardFiltersBar } from '@/page-layout/dashboard-filters/components/DashboardFiltersBar';
import { lastDashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/lastDashboardFilterOverridesFamilyState';
import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import {
  makeDraft,
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import { PageLayoutSidePanelTargetProvider } from '@/side-panel/pages/page-layout/components/PageLayoutSidePanelTargetProvider';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { SidePanelPages } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedWorkspaceMemberRecords } from '~/testing/mock-data/generated/data/workspaceMembers/mock-workspaceMembers-data';
import { MemoryRouterAppNavigatorProvider } from '~/testing/components/MemoryRouterAppNavigatorProvider';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const PAGE_LAYOUT_ID = 'dashboard-date-filters-bar-story';
const OVERVIEW_TAB_ID = 'overview';
const TEAM_TAB_ID = 'team';
const PIPELINE_CHART_ID = 'pipeline-chart';
const TEAM_CHART_ID = 'team-chart';

const makeDateFilter = ({
  id,
  label,
  widgetId,
}: {
  id: string;
  label: string;
  widgetId: string;
}): NonNullable<PageLayout['filters']>[number] => ({
  __typename: 'PageLayoutFilter',
  id,
  type: PageLayoutFilterType.DATE,
  label,
  icon: null,
  position: 0,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.IS_IN_PAST,
    value: '',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `${id}-${widgetId}`,
      pageLayoutWidgetId: widgetId,
      fieldMetadataId: 'close-date-field',
    },
  ],
});

const stageFieldMetadataItem = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
  fieldName: 'stage',
});

const stageFilter: NonNullable<PageLayout['filters']>[number] = {
  __typename: 'PageLayoutFilter',
  id: 'stage',
  type: PageLayoutFilterType.SELECT,
  label: 'Stage',
  icon: null,
  position: 1,
  fieldMetadataId: stageFieldMetadataItem.id,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.IS,
    value: '["MEETING"]',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `stage-${PIPELINE_CHART_ID}`,
      pageLayoutWidgetId: PIPELINE_CHART_ID,
      fieldMetadataId: stageFieldMetadataItem.id,
    },
  ],
};

const ownerFilter: NonNullable<PageLayout['filters']>[number] = {
  __typename: 'PageLayoutFilter',
  id: 'owner',
  type: PageLayoutFilterType.RELATION,
  label: 'Owner',
  icon: null,
  position: 2,
  targetObjectMetadataId:
    getMockObjectMetadataItemOrThrow('workspaceMember').id,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.IS,
    value: JSON.stringify({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: [],
    }),
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `owner-${PIPELINE_CHART_ID}`,
      pageLayoutWidgetId: PIPELINE_CHART_ID,
      fieldMetadataId: 'owner-field',
    },
  ],
};

const amountFilter: NonNullable<PageLayout['filters']>[number] = {
  __typename: 'PageLayoutFilter',
  id: 'amount',
  type: PageLayoutFilterType.NUMBER,
  label: 'Amount',
  icon: null,
  position: 3,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
    value: '10000',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `amount-${PIPELINE_CHART_ID}`,
      pageLayoutWidgetId: PIPELINE_CHART_ID,
      fieldMetadataId: 'amount-field',
    },
  ],
};

const pageLayout: PageLayout = {
  ...makeDraft([
    makeTab(OVERVIEW_TAB_ID, [
      makeWidget(PIPELINE_CHART_ID, 0, OVERVIEW_TAB_ID),
    ]),
    makeTab(TEAM_TAB_ID, [makeWidget(TEAM_CHART_ID, 0, TEAM_TAB_ID)], 1),
  ]),
  id: PAGE_LAYOUT_ID,
  type: PageLayoutType.DASHBOARD,
  applicationId: '',
  width: PageLayoutWidth.WIDE,
  universalIdentifier: PAGE_LAYOUT_ID,
  isSystemSideEffect: false,
  createdAt: MOCKED_DATE,
  updatedAt: MOCKED_DATE,
  deletedAt: null,
  filters: [
    makeDateFilter({
      id: 'reporting-period',
      label: 'Reporting period',
      widgetId: PIPELINE_CHART_ID,
    }),
    makeDateFilter({
      id: 'team-period',
      label: 'Team period',
      widgetId: TEAM_CHART_ID,
    }),
  ],
};

type SavedValue = NonNullable<PageLayout['filters']>[number]['defaultValue'];

const SAVED_DAY: SavedValue = {
  __typename: 'PageLayoutFilterDefaultValue',
  operand: ViewFilterOperand.IS,
  value: '2020-01-15',
};

const VIEWER_SEARCH = '?pageLayoutFilter[reporting-period][IS_IN_FUTURE]=';

const SearchMemoryRouterDecorator: Decorator = (Story, { parameters }) => (
  <MemoryRouter initialEntries={[{ pathname: '/', search: parameters.search }]}>
    <MemoryRouterAppNavigatorProvider>
      <Story />
    </MemoryRouterAppNavigatorProvider>
  </MemoryRouter>
);

const setSavedValue = (defaultValue: SavedValue) => {
  jotaiStore.set(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    {
      ...pageLayout,
      filters: pageLayout.filters?.map((filter) => ({
        ...filter,
        defaultValue,
      })),
    },
  );
};

const nameFilter: NonNullable<PageLayout['filters']>[number] = {
  __typename: 'PageLayoutFilter',
  id: 'name',
  type: PageLayoutFilterType.TEXT,
  label: 'Name',
  icon: null,
  position: 4,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.CONTAINS,
    value: 'acme',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `name-${PIPELINE_CHART_ID}`,
      pageLayoutWidgetId: PIPELINE_CHART_ID,
      fieldMetadataId: 'name-field',
    },
  ],
};

const visaSponsorshipFilter: NonNullable<PageLayout['filters']>[number] = {
  __typename: 'PageLayoutFilter',
  id: 'visa-sponsorship',
  type: PageLayoutFilterType.BOOLEAN,
  label: 'Visa sponsorship',
  icon: null,
  position: 5,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.IS,
    value: 'true',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `visa-sponsorship-${PIPELINE_CHART_ID}`,
      pageLayoutWidgetId: PIPELINE_CHART_ID,
      fieldMetadataId: 'visa-sponsorship-field',
    },
  ],
};

const meta: Meta<typeof DashboardFiltersBar> = {
  title: 'Modules/PageLayout/DashboardFilters/DashboardFiltersBar',
  component: DashboardFiltersBar,
  decorators: [
    (Story) => (
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={jotaiStore}
      >
        <PageLayoutSidePanelTargetProvider
          pageLayoutId={PAGE_LAYOUT_ID}
          targetRecordIdentifier={{
            id: 'dashboard-record',
            targetObjectNameSingular: 'dashboard',
          }}
        >
          <Story />
        </PageLayoutSidePanelTargetProvider>
      </PageLayoutTestWrapper>
    ),
    ComponentDecorator,
    SearchMemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    container: { width: 700 },
  },
  args: { activeTabId: OVERVIEW_TAB_ID },
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      pageLayout,
    );
    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
      toDraftPageLayout(pageLayout),
    );
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      false,
    );
    jotaiStore.set(
      dashboardFilterEditingIdComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      null,
    );
    jotaiStore.set(sidePanelNavigationStackState.atom, []);
    jotaiStore.set(
      lastDashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
      {},
    );
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowsFiltersOfTheActiveTab: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Reporting period');
    await canvas.findByText(': Past');
    expect(canvas.queryByText('Team period')).toBeNull();
  },
};

export const RestoresTheLastPicksOfThisTab: Story = {
  beforeEach: () => {
    jotaiStore.set(
      lastDashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
      {
        'reporting-period': {
          operand: ViewFilterOperand.IS_IN_FUTURE,
          value: '',
        },
      },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(': Future');
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Past');
    expect(
      jotaiStore.get(
        lastDashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
      ),
    ).toEqual({});
  },
};

export const ViewerPicksSelectOptionsThenResets: Story = {
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [stageFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': Meeting');
    await userEvent.click(await canvas.findByText('Stage'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Proposal' }),
    );

    await canvas.findByText(': Meeting, Proposal');

    await userEvent.click(await body.findByText('Is'));
    await userEvent.click(await body.findByRole('option', { name: 'Is not' }));

    await canvas.findByText(': Not Meeting, Proposal');
    await userEvent.click(await body.findByRole('button', { name: 'Close' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Meeting');
  },
};

export const ViewerSelectOptionsKeepTheFieldOrder: Story = {
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [stageFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Stage'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Proposal' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Meeting' }));
    await userEvent.click(await body.findByRole('option', { name: 'Meeting' }));
    await userEvent.click(
      await body.findByRole('option', { name: 'No value' }),
    );

    await canvas.findByText(': No value, Meeting, Proposal');
  },
};

export const ViewerPicksAWorkspaceMemberThenResets: Story = {
  decorators: [ToastDecorator],
  parameters: {
    msw: {
      handlers: [
        graphql.query('CombinedFindManyRecords', () =>
          HttpResponse.json({
            data: {
              workspaceMembers: {
                edges: mockedWorkspaceMemberRecords
                  .filter(({ name }) => name.firstName === 'Tim')
                  .map((node) => ({ node, cursor: '' })),
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: null,
                  endCursor: null,
                },
                totalCount: 1,
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [ownerFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': Me');
    await userEvent.click(await canvas.findByText('Owner'));
    await userEvent.click(await body.findByRole('option', { name: 'Me' }));

    await userEvent.click(
      await body.findByRole('option', { name: 'Tim Apple' }),
    );

    await canvas.findByText(': Tim Apple');
    await userEvent.click(await body.findByRole('button', { name: 'Close' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Me');
  },
};

export const RelationFilterKeepsRecordsItCannotFind: Story = {
  decorators: [ToastDecorator],
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      {
        ...pageLayout,
        filters: [
          {
            ...ownerFilter,
            defaultValue: {
              __typename: 'PageLayoutFilterDefaultValue',
              operand: ViewFilterOperand.IS,
              value: JSON.stringify({
                isCurrentWorkspaceMemberSelected: false,
                selectedRecordIds: ['20202020-0000-4000-8000-00000000dead'],
              }),
            },
          },
        ],
      },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': Unknown record');
    await userEvent.click(await canvas.findByText('Owner'));
    const me = await body.findByRole('option', { name: 'Me' });

    await userEvent.click(me);
    await canvas.findByText(': Me');
    expect(canvas.getByRole('button', { name: 'Reset' })).toBeVisible();

    await userEvent.click(me);
    await canvas.findByText(': Unknown record');
    await waitFor(() =>
      expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull(),
    );

    await userEvent.click(
      await body.findByRole('option', { name: 'Unknown record' }),
    );
    await waitFor(() =>
      expect(canvas.queryByText(': Unknown record')).toBeNull(),
    );
    expect(canvas.getByRole('button', { name: 'Reset' })).toBeVisible();
  },
};

export const ViewerPicksIsEmptyOnARelationFilter: Story = {
  decorators: [ToastDecorator],
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [ownerFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Owner'));
    await userEvent.click(await body.findByText('Is'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Is empty' }),
    );

    await canvas.findByText(': Empty');
    expect(body.queryByRole('textbox', { name: /Search/ })).toBeNull();
    expect(body.queryByRole('option', { name: 'Me' })).toBeNull();
    await userEvent.click(await body.findByRole('button', { name: 'Close' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Me');
  },
};

export const ViewerTypesANumberThenResets: Story = {
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [amountFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText('≥ 10000');
    await userEvent.click(await canvas.findByText('Amount'));
    await userEvent.click(await body.findByText('Greater than or equal'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Less than or equal' }),
    );

    const input = await body.findByRole('spinbutton', { name: 'Amount' });

    await userEvent.clear(input);
    await userEvent.type(input, '500{Enter}');

    await canvas.findByText('≤ 500');
    expect(body.queryByRole('spinbutton', { name: 'Amount' })).toBeNull();
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText('≥ 10000');
  },
};

export const ViewerTypesTextThenResets: Story = {
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [nameFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': acme');
    await userEvent.click(await canvas.findByText('Name'));

    const input = await body.findByRole('textbox', { name: 'Name' });

    await userEvent.clear(input);
    await userEvent.type(input, 'globex{Enter}');

    await canvas.findByText(': globex');
    expect(body.queryByRole('textbox', { name: 'Name' })).toBeNull();
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': acme');
  },
};

export const ViewerPicksFalseThenAnyThenResets: Story = {
  beforeEach: () => {
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      { ...pageLayout, filters: [visaSponsorshipFilter] },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': True');
    await userEvent.click(await canvas.findByText('Visa sponsorship'));
    await userEvent.click(await body.findByRole('option', { name: 'False' }));

    await canvas.findByText(': False');
    expect(body.queryByRole('option', { name: 'False' })).toBeNull();

    await userEvent.click(await canvas.findByText('Visa sponsorship'));
    await userEvent.click(await body.findByRole('option', { name: 'Any' }));

    await waitFor(() => expect(canvas.queryByText(/^: /)).toBeNull());
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': True');
  },
};

export const ViewerPicksAnotherOperandThenResets: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(await body.findByText('Is in past'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Is today' }),
    );

    await canvas.findByText(': Today');
    expect(jotaiStore.get(sidePanelNavigationStackState.atom)).toEqual([]);
    await userEvent.click(await body.findByRole('button', { name: 'Close' }));

    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Past');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  },
};

export const ViewerGoesBackToTheSavedOperand: Story = {
  beforeEach: () => setSavedValue(SAVED_DAY),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const savedValueLabel = (await canvas.findByText(/^: /)).textContent ?? '';

    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(await body.findByText('Is'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Is today' }),
    );

    await canvas.findByText(': Today');
    await userEvent.click(await body.findByText('Is today'));
    await userEvent.click(await body.findByRole('option', { name: 'Is' }));

    await waitFor(() =>
      expect(canvas.getByText(/^: /).textContent).toBe(savedValueLabel),
    );
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  },
};

export const ViewerPicksADate: Story = {
  beforeEach: () => setSavedValue(SAVED_DAY),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const savedValueLabel = (await canvas.findByText(/^: /)).textContent ?? '';

    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(
      await body.findByRole('gridcell', {
        name: /^Choose Monday, January 20th, 2020/,
      }),
    );

    await waitFor(() =>
      expect(canvas.getByText(/^: /).textContent).not.toBe(savedValueLabel),
    );
    await canvas.findByRole('button', { name: 'Reset' });
  },
};

export const ViewerClearsTheDate: Story = {
  beforeEach: () => setSavedValue(SAVED_DAY),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(/^: /);
    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(await body.findByText('Clear'));

    await canvas.findByRole('button', { name: 'Reset' });
    expect(canvas.queryByText(/^: /)).toBeNull();
  },
};

export const FilterWithoutSavedValueTakesTheHighlightedDay: Story = {
  beforeEach: () => setSavedValue(null),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Reporting period'));
    await body.findByText('Is');
    expect(canvas.queryByText(/^: /)).toBeNull();

    await userEvent.click(
      await body.findByRole('gridcell', { selected: true }),
    );

    await canvas.findByText(/^: /);
    await canvas.findByRole('button', { name: 'Reset' });
  },
};

export const EditorChangesTheSavedDefault: Story = {
  parameters: { search: VIEWER_SEARCH },
  beforeEach: () => {
    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      true,
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText(': Past');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();

    await userEvent.click(await canvas.findByText('Reporting period'));
    await waitFor(() =>
      expect(jotaiStore.get(sidePanelNavigationStackState.atom)).toEqual([
        expect.objectContaining({
          page: SidePanelPages.DashboardFilterSettings,
          pageTitle: 'Reporting period',
        }),
      ]),
    );
    expect(
      jotaiStore.get(
        dashboardFilterEditingIdComponentState.atomFamily({
          instanceId: PAGE_LAYOUT_ID,
        }),
      ),
    ).toBe('reporting-period');
    await userEvent.click(await body.findByText('Is in past'));
    await userEvent.click(
      await body.findByRole('option', { name: 'Is today' }),
    );

    await canvas.findByText(': Today');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();

    jotaiStore.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      false,
    );

    await canvas.findByText(': Future');
    await canvas.findByRole('button', { name: 'Reset' });
  },
};
