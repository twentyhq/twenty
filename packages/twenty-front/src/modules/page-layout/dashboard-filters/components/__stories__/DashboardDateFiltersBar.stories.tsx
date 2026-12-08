import { DashboardDateFiltersBar } from '@/page-layout/dashboard-filters/components/DashboardDateFiltersBar';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesKey } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesKey';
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
import { buildDefaultBarChartConfiguration } from '@/page-layout/utils/buildDefaultBarChartConfiguration';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
  WidgetType,
} from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { mockedWorkspaceMemberRecords } from '~/testing/mock-data/generated/data/workspaceMembers/mock-workspaceMembers-data';

const PAGE_LAYOUT_ID = 'dashboard-date-filters-bar-story';
const TAB_ID = 'overview';
const FILTER_ID = 'reporting-period';

const pageLayout: PageLayout = {
  ...makeDraft([
    makeTab(TAB_ID, [
      {
        ...makeWidget('pipeline-chart', 0, TAB_ID),
        type: WidgetType.GRAPH,
        configuration: buildDefaultBarChartConfiguration({}),
      },
    ]),
  ]),
  id: PAGE_LAYOUT_ID,
  type: PageLayoutType.DASHBOARD,
  applicationId: '',
  universalIdentifier: PAGE_LAYOUT_ID,
  isSystemSideEffect: false,
  createdAt: MOCKED_DATE,
  updatedAt: MOCKED_DATE,
  deletedAt: null,
  filters: [
    {
      __typename: 'PageLayoutFilter',
      id: FILTER_ID,
      type: PageLayoutFilterType.DATE,
      label: 'Reporting period',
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
          id: 'pipeline-chart-binding',
          pageLayoutWidgetId: 'pipeline-chart',
          fieldMetadataId: 'close-date',
        },
      ],
    },
  ],
};

const initializeStory = ({
  isInEditMode,
  overrides,
}: {
  isInEditMode: boolean;
  overrides: DashboardFilterOverrides;
}) => {
  jotaiStore.set(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    pageLayout,
  );
  jotaiStore.set(
    pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
    pageLayout,
  );
  jotaiStore.set(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    isInEditMode,
  );
  jotaiStore.set(
    dashboardFilterOverridesFamilyState.atomFamily(
      getDashboardFilterOverridesKey({
        workspaceMemberId: mockedWorkspaceMemberRecords[0].id,
        pageLayoutId: PAGE_LAYOUT_ID,
      }),
    ),
    overrides,
  );
};

const meta: Meta<typeof DashboardDateFiltersBar> = {
  title: 'Modules/PageLayout/DashboardFilters/DashboardDateFiltersBar',
  component: DashboardDateFiltersBar,
  decorators: [
    (Story) => (
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={jotaiStore}
      >
        <Story />
      </PageLayoutTestWrapper>
    ),
    ComponentDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: { container: { width: 700, height: 500 } },
  args: { activeTabId: TAB_ID },
  beforeEach: () => {
    initializeStory({ isInEditMode: false, overrides: {} });
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const SavedDefault: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Reporting period');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  },
};

export const PickAnotherValueThenReset: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(await page.findByText('Is in past'));
    await userEvent.click(await page.findByText('Is in future'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByText('Is in future')).toBeNull());

    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await waitFor(() =>
      expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull(),
    );
  },
};

export const ValuePickedByViewer: Story = {
  beforeEach: () => {
    initializeStory({
      isInEditMode: false,
      overrides: {
        [FILTER_ID]: { operand: ViewFilterOperand.IS, value: '2026-12-04' },
      },
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await canvas.findByRole('button', { name: 'Reset' });
    await userEvent.click(await canvas.findByText('Reporting period'));

    await page.findByText('Is');
  },
};

export const EditMode: Story = {
  beforeEach: () => {
    initializeStory({ isInEditMode: true, overrides: {} });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Reporting period');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  },
};
