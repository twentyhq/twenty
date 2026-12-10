import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { SidePanelDashboardDateFilterSettings } from '@/side-panel/pages/page-layout/components/SidePanelDashboardDateFilterSettings';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { SidePanelPages } from 'twenty-shared/types';
import { IconCalendarEvent } from 'twenty-ui/icon';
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
    jotaiStore.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.DashboardDateFilterSettings,
        pageTitle: 'Reporting period',
        pageIcon: IconCalendarEvent,
        pageId: 'dashboard-date-filter-settings',
        pageLayoutSidePanelTarget: {
          pageLayoutId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
          targetRecordIdentifier: {
            targetObjectNameSingular: 'dashboard',
            id: 'dashboard-record',
          },
        },
      },
    ]);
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
    await userEvent.tab();

    await waitFor(() => expect(nameInput).toHaveValue('Closing window'));
    expect(jotaiStore.get(draftState).filters?.[0].label).toBe(
      'Closing window',
    );
    expect(
      jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)?.pageTitle,
    ).toBe('Closing window');
  },
};

export const EmptyNameKeepsLastName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameInput = await canvas.findByRole('textbox', { name: 'Name' });

    await userEvent.clear(nameInput);
    await userEvent.tab();

    await waitFor(() => expect(nameInput).toHaveValue('Reporting period'));
    expect(jotaiStore.get(draftState).filters?.[0].label).toBe(
      'Reporting period',
    );
  },
};

export const OpenChartOnAnotherTab: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const activeTabIdState = activeTabIdComponentState.atomFamily({
      instanceId: getTabListInstanceIdFromPageLayoutAndRecord({
        pageLayoutId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
        layoutType: jotaiStore.get(draftState).type,
        targetRecordIdentifier: {
          id: 'dashboard-date-filter-story-record',
          targetObjectNameSingular: 'opportunity',
        },
      }),
    });
    jotaiStore.set(activeTabIdState, 'another-tab');
    jotaiStore.set(
      pageLayoutEditingWidgetIdComponentState.atomFamily({
        instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
      }),
      null,
    );

    await userEvent.click(
      await canvas.findByRole('button', {
        name: CHART_SETTINGS_STORY_DATA.widgetId,
      }),
    );

    expect(jotaiStore.get(activeTabIdState)).toBe(
      CHART_SETTINGS_STORY_DATA.tabId,
    );
    expect(
      jotaiStore.get(
        pageLayoutEditingWidgetIdComponentState.atomFamily({
          instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
        }),
      ),
    ).toBe(CHART_SETTINGS_STORY_DATA.widgetId);
    expect(jotaiStore.get(sidePanelNavigationStackState.atom)).toEqual([
      expect.objectContaining({ page: SidePanelPages.DashboardChartSettings }),
    ]);
  },
};
