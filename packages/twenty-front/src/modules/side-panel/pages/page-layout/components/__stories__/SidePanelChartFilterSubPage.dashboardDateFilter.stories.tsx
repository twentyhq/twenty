import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SidePanelChartFilterSubPage } from '@/side-panel/pages/page-layout/components/SidePanelChartFilterSubPage';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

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
