import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { SidePanelChartFilterSubPage } from '@/side-panel/pages/page-layout/components/SidePanelChartFilterSubPage';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  FeatureFlagKey,
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const { pageLayoutId, widgetId } = CHART_SETTINGS_STORY_DATA;
const draftState = pageLayoutDraftComponentState.atomFamily({
  instanceId: pageLayoutId,
});

const meta: Meta<typeof SidePanelChartFilterSubPage> = {
  title:
    'Modules/SidePanel/PageLayout/ChartFiltersSettings/DashboardDateFilter',
  component: SidePanelChartFilterSubPage,
  decorators: [
    (Story) => (
      <DashboardDateFilterStoryPanel>
        <Story />
      </DashboardDateFilterStoryPanel>
    ),
    ComponentDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: { container: { width: 900, height: 600 } },
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
      ],
    });
    initializeDashboardDateFilterStory();
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ConnectedDashboardFilter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Where');
    await canvas.findByText('Reporting period');
    await canvas.findByRole('button', { name: 'Connect dashboard filter' });
  },
};

export const Disconnect: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', {
        name: 'Disconnect Reporting period',
      }),
    );

    await waitFor(() =>
      expect(canvas.queryByText('Reporting period')).toBeNull(),
    );
  },
};

export const ReplaceWithNewDashboardFilter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Connect dashboard filter' }),
    );
    await userEvent.click(await page.findByText('New dashboard filter'));

    const nameInput = await page.findByRole('textbox', { name: 'Filter name' });

    await waitFor(() => expect(nameInput).toHaveFocus());
    expect(nameInput).toHaveValue('Close date');

    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Closing window');
    await userEvent.click(await page.findByRole('button', { name: 'Create' }));

    await canvas.findByText('Closing window');
    expect(canvas.queryByText('Reporting period')).toBeNull();
  },
};

export const SwitchToAnotherDashboardFilter: Story = {
  beforeEach: () => {
    const createdAtField = getMockFieldMetadataItemOrThrow({
      objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
      fieldName: 'createdAt',
    });
    const draft = jotaiStore.get(draftState);

    jotaiStore.set(draftState, {
      ...draft,
      filters: [
        ...(draft.filters ?? []),
        {
          id: 'creation-period',
          type: PageLayoutFilterType.DATE,
          label: 'Creation period',
          position: 1,
          bindings: [
            {
              id: `creation-period-${widgetId}`,
              pageLayoutWidgetId: widgetId,
              fieldMetadataId: createdAtField.id,
            },
          ],
        },
        {
          id: 'fiscal-year',
          type: PageLayoutFilterType.DATE,
          label: 'Fiscal year',
          position: 2,
          bindings: [
            {
              id: 'fiscal-year-other-chart',
              pageLayoutWidgetId: 'other-chart',
              fieldMetadataId: createdAtField.id,
            },
          ],
        },
      ],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await canvas.findByText('Creation period');
    const [reportingPeriodPicker] = await canvas.findAllByRole('button', {
      name: 'Connect dashboard filter',
    });

    await userEvent.click(reportingPeriodPicker);

    const fiscalYearOption = await page.findByText('Fiscal year');

    expect(page.getAllByText('Creation period')).toHaveLength(1);
    expect(page.getAllByText('Reporting period')).toHaveLength(2);

    await userEvent.click(fiscalYearOption);

    await canvas.findByText('Fiscal year');
    expect(canvas.queryByText('Reporting period')).toBeNull();
    expect(canvas.getByText('Creation period')).toBeVisible();
  },
};

const initializeChartDateRule = ({
  operand,
  value,
}: {
  operand: ViewFilterOperand;
  value: string;
}) => {
  const closeDateField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
    fieldName: 'closeDate',
  });
  const draft = jotaiStore.get(draftState);

  jotaiStore.set(draftState, {
    ...draft,
    filters: draft.filters?.map((filter) => ({
      ...filter,
      bindings: filter.bindings.map((binding) => ({
        ...binding,
        pageLayoutWidgetId: 'other-chart',
      })),
    })),
    tabs: draft.tabs.map((tab) => ({
      ...tab,
      widgets: tab.widgets.map((widget) => ({
        ...widget,
        configuration: {
          ...widget.configuration,
          filter: {
            recordFilters: [
              {
                id: 'close-date-rule',
                fieldMetadataId: closeDateField.id,
                operand,
                value,
                recordFilterGroupId: 'root-group',
              },
            ],
            recordFilterGroups: [
              {
                id: 'root-group',
                logicalOperator: RecordFilterGroupLogicalOperator.AND,
              },
            ],
          },
        },
      })),
    })),
  });
};

export const ConvertDateRuleToExistingDashboardFilter: Story = {
  beforeEach: () =>
    initializeChartDateRule({
      operand: ViewFilterOperand.IS_BEFORE,
      value: '2026-12-04',
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await canvas.findByText('Is before');
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Connect dashboard filter' }),
    );
    await userEvent.click(await page.findByText('Reporting period'));

    await canvas.findByRole('button', { name: 'Disconnect Reporting period' });
    expect(canvas.queryByText('Is before')).toBeNull();
  },
};

export const ConvertDateRuleToNewDashboardFilter: Story = {
  beforeEach: () =>
    initializeChartDateRule({
      operand: ViewFilterOperand.IS_IN_PAST,
      value: '',
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Connect dashboard filter' }),
    );
    await userEvent.click(await page.findByText('New dashboard filter'));
    expect(canvas.getByText('Is in past')).toBeVisible();

    await userEvent.click(await page.findByRole('button', { name: 'Create' }));

    await canvas.findByRole('button', { name: 'Disconnect Close date' });
    expect(canvas.queryByText('Is in past')).toBeNull();
  },
};

export const DateRangePickerAlignment: Story = {
  beforeEach: () =>
    initializeChartDateRule({
      operand: ViewFilterOperand.IS_BETWEEN,
      value: '',
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const connectButton = await canvas.findByRole('button', {
      name: 'Connect dashboard filter',
    });
    const endDateLabel = canvas.getByText('End date');

    expect(connectButton.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      endDateLabel.getBoundingClientRect().bottom,
    );
  },
};

const expectNoDashboardFilterRule = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);

  await canvas.findByRole('button', { name: 'Add filter' });
  expect(canvas.queryByText('Reporting period')).toBeNull();
};

export const HiddenOnChartsWithoutDashboardFilters: Story = {
  beforeEach: () => {
    initializeDashboardDateFilterStory({ chartType: 'aggregate' });
  },
  play: ({ canvasElement }) => expectNoDashboardFilterRule(canvasElement),
};

export const HiddenWhenDashboardFiltersAreOff: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  },
  play: ({ canvasElement }) => expectNoDashboardFilterRule(canvasElement),
};
