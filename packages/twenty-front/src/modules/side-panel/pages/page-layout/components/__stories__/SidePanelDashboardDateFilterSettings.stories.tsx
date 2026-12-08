import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { SidePanelDashboardDateFilterSettings } from '@/side-panel/pages/page-layout/components/SidePanelDashboardDateFilterSettings';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { DASHBOARD_DATE_FILTER_STORY_FILTER_ID } from '@/side-panel/pages/page-layout/components/__stories__/dashboardDateFilterStoryFilterId';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';

const draftState = pageLayoutDraftComponentState.atomFamily({
  instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
});

const meta: Meta<typeof SidePanelDashboardDateFilterSettings> = {
  title: 'Modules/SidePanel/PageLayout/SidePanelDashboardDateFilterSettings',
  component: SidePanelDashboardDateFilterSettings,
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
    initializeDashboardDateFilterStory();
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ConnectedToOneChart: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Reporting period',
    );
    await canvas.findByRole('button', {
      name: CHART_SETTINGS_STORY_DATA.widgetId,
    });
  },
};

export const Rename: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameInput = await canvas.findByRole('textbox', { name: 'Name' });

    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Closing window');

    await waitFor(() =>
      expect(
        jotaiStore.get(draftState).dateFilterEdits?.[
          DASHBOARD_DATE_FILTER_STORY_FILTER_ID
        ]?.label,
      ).toBe('Closing window'),
    );
  },
};

export const EmptyNameKeepsLastName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameInput = await canvas.findByRole('textbox', { name: 'Name' });

    await userEvent.clear(nameInput);
    await userEvent.tab();

    await waitFor(() => expect(nameInput).toHaveValue('Reporting period'));
  },
};
