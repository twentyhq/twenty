import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { SidePanelPageLayoutInfo } from '@/side-panel/components/SidePanelPageLayoutInfo';
import { SidePanelDashboardFilterSettings } from '@/side-panel/pages/page-layout/components/SidePanelDashboardFilterSettings';
import { CHART_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/__stories__/chartSettingsStoryData';
import { DashboardDateFilterStoryPanel } from '@/side-panel/pages/page-layout/components/__stories__/DashboardDateFilterStoryPanel';
import { initializeDashboardDateFilterStory } from '@/side-panel/pages/page-layout/components/__stories__/initializeDashboardDateFilterStory';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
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

const meta: Meta<typeof SidePanelDashboardFilterSettings> = {
  title: 'Modules/SidePanel/PageLayout/SidePanelDashboardFilterSettings',
  component: SidePanelDashboardFilterSettings,
  decorators: [
    (Story) => (
      <DashboardDateFilterStoryPanel>
        <SidePanelPageLayoutInfo
          pageLayoutId={CHART_SETTINGS_STORY_DATA.pageLayoutId}
        />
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
        page: SidePanelPages.DashboardFilterSettings,
        pageTitle: 'Reporting period',
        pageIcon: IconCalendarEvent,
        pageId: 'dashboard-filter-settings',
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

    expect(await canvas.findByText('Dashboard filter')).toBeVisible();
    expect(canvas.getByText('Reporting period')).toBeVisible();
    expect(canvas.getByText('Used by')).toBeVisible();
    await canvas.findByRole('button', {
      name: CHART_SETTINGS_STORY_DATA.widgetId,
    });

    jotaiStore.set(
      pageLayoutEditingWidgetIdComponentState.atomFamily({
        instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
      }),
      null,
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(
        jotaiStore.get(
          pageLayoutEditingWidgetIdComponentState.atomFamily({
            instanceId: CHART_SETTINGS_STORY_DATA.pageLayoutId,
          }),
        ),
      ).toBe(CHART_SETTINGS_STORY_DATA.widgetId),
    );
  },
};

export const NotConnected: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [reportingPeriod] = jotaiStore.get(draftState).filters ?? [];
    jotaiStore.set(draftState, {
      ...jotaiStore.get(draftState),
      filters: [{ ...reportingPeriod, bindings: [] }],
    });

    expect(await canvas.findByText('No connected widgets')).toBeVisible();
    expect(canvas.queryByText('Used by')).not.toBeInTheDocument();
  },
};

export const RenameFromTheHeader: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Reporting period'));
    const titleInput = await canvas.findByRole('textbox');
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, 'Closing window{Enter}');

    expect(await canvas.findByText('Closing window')).toBeVisible();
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

    await userEvent.click(await canvas.findByText('Reporting period'));
    const titleInput = await canvas.findByRole('textbox');
    await userEvent.clear(titleInput);
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(canvas.queryByRole('textbox')).not.toBeInTheDocument(),
    );
    expect(jotaiStore.get(draftState).filters?.[0].label).toBe(
      'Reporting period',
    );
    expect(
      jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)?.pageTitle,
    ).toBe('Reporting period');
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

export const Delete: Story = {
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const [reportingPeriod] = jotaiStore.get(draftState).filters ?? [];
    const createdAt = {
      ...reportingPeriod,
      id: 'created-at',
      label: 'Created at',
      position: 1,
      bindings: [],
    };
    jotaiStore.set(draftState, {
      ...jotaiStore.get(draftState),
      filters: [reportingPeriod, createdAt],
    });
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    await userEvent.click(await body.findByRole('button', { name: 'Options' }));
    await userEvent.click(
      await body.findByRole('menuitem', { name: 'Delete dashboard filter' }),
    );

    await waitFor(() =>
      expect(jotaiStore.get(draftState).filters).toEqual([createdAt]),
    );
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  },
};
