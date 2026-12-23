import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { RecordFieldsComponentInstanceContext } from '@/object-record/record-field/states/context/RecordFieldsComponentInstanceContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { SidePanelChartFilterSubPage } from '@/side-panel/pages/page-layout/components/SidePanelChartFilterSubPage';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { initializeChartDateRule } from '@/side-panel/pages/page-layout/components/__stories__/initializeChartDateRule';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { getChartFiltersSettingsInstanceId } from '@/side-panel/pages/page-layout/utils/getChartFiltersSettingsInstanceId';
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
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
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

export const NewRulesAreAddedBelowConnectedRules: Story = {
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
      ],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add filter' }),
    );
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add filter rule' }),
    );
    await userEvent.click(await page.findByText('Add rule'));

    await canvas.findByText('Creation period');
    const andLabels = await canvas.findAllByText('And');

    expect(canvas.getAllByText('Where')).toHaveLength(1);
    expect(andLabels).toHaveLength(3);

    await userEvent.click(andLabels[2]);

    expect(await page.findByText('Or')).toBeVisible();
  },
};

export const Disconnect: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', {
        name: 'Disconnect Reporting period',
      }),
    );

    await canvas.findByText('Is relative');
    expect(canvas.queryByText('Reporting period')).toBeNull();

    await userEvent.click(canvas.getByText('Day'));
    await userEvent.click(await page.findByText('Week'));

    await waitFor(() =>
      expect(
        jotaiStore.get(
          currentRecordFiltersComponentState.atomFamily({
            instanceId: getChartFiltersSettingsInstanceId({
              widgetId,
              objectMetadataItemId:
                getMockObjectMetadataItemOrThrow('opportunity').id,
            }).instanceId,
          }),
        )[0]?.value,
      ).toContain('WEEK'),
    );
  },
};

export const RemoveConnectedRule: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Record filter rule options' }),
    );
    await userEvent.click(await page.findByText('Remove rule'));

    await waitFor(() =>
      expect(canvas.queryByText('Reporting period')).toBeNull(),
    );
    expect(canvas.queryByText('Is relative')).toBeNull();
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

export const CreateDashboardFilterWithDefaultValue: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Connect dashboard filter' }),
    );
    await userEvent.click(await page.findByText('New dashboard filter'));

    await userEvent.click(
      await page.findByRole('button', { name: 'Condition' }),
    );
    await userEvent.click(
      await page.findByRole('option', { name: 'Is in past' }),
    );

    expect(await page.findByText('is in past')).toBeVisible();
    expect(jotaiStore.get(draftState).filters).toHaveLength(1);

    await userEvent.click(await page.findByRole('button', { name: 'Create' }));

    await canvas.findByRole('button', { name: 'Disconnect Close date' });
    expect(
      jotaiStore
        .get(draftState)
        .filters?.find(({ label }) => label === 'Close date')?.defaultValue,
    ).toEqual({ operand: ViewFilterOperand.IS_IN_PAST, value: '' });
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

    expect(
      await page.findByRole('button', { name: /^Creation period/ }),
    ).toBeDisabled();
    expect(page.getAllByText('Reporting period')).toHaveLength(2);

    await userEvent.click(fiscalYearOption);

    await canvas.findByText('Fiscal year');
    expect(canvas.queryByText('Reporting period')).toBeNull();
    expect(canvas.getByText('Creation period')).toBeVisible();
  },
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

export const DateRuleInOrGroupCannotBeConverted: Story = {
  beforeEach: () =>
    initializeChartDateRule({
      operand: ViewFilterOperand.IS_BEFORE,
      value: '2026-12-04',
      logicalOperator: RecordFilterGroupLogicalOperator.OR,
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Is before');
    expect(
      canvas.queryByRole('button', { name: 'Connect dashboard filter' }),
    ).not.toBeInTheDocument();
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

export const ConnectedDashboardFilterOnNumberChart: Story = {
  beforeEach: () => {
    initializeDashboardDateFilterStory({ chartType: 'aggregate' });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Reporting period');
    await canvas.findByRole('button', { name: 'Connect dashboard filter' });
  },
};

export const HiddenWhenDashboardFiltersAreOff: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  },
  play: ({ canvasElement }) => expectNoDashboardFilterRule(canvasElement),
};

export const RecordEntryForEveryRelation: Story = {
  decorators: [
    (Story) => (
      <RecordFieldsComponentInstanceContext.Provider
        value={{ instanceId: 'chart-filter-story' }}
      >
        <Story />
      </RecordFieldsComponentInstanceContext.Provider>
    ),
    ToastDecorator,
  ],
  parameters: { msw: graphqlMocks },
  beforeEach: () =>
    initializeChartDateRule({
      operand: ViewFilterOperand.IS_BEFORE,
      value: '2026-12-04',
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Close date' }),
    );
    const popup = await body.findByRole('dialog', { name: 'Select field' });
    await userEvent.click(
      within(popup).getByRole('button', { name: 'Company' }),
    );
    await within(popup).findByRole('button', { name: 'Employees' });
    await userEvent.click(
      within(popup).getByRole('button', { name: 'Company' }),
    );

    await waitFor(() => expect(popup).not.toBeInTheDocument());
    await canvas.findByRole('button', { name: 'Company' });
    await canvas.findByRole('button', { name: 'Connect dashboard filter' });
  },
};
