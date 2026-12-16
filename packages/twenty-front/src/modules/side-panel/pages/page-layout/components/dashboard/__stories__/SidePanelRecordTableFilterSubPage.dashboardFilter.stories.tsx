import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { initializeRecordTableWidgetSettingsStory } from '@/side-panel/pages/page-layout/components/dashboard/__stories__/initializeRecordTableWidgetSettingsStory';
import { RECORD_TABLE_WIDGET_SETTINGS_STORY_DATA } from '@/side-panel/pages/page-layout/components/dashboard/__stories__/recordTableWidgetSettingsStoryData';
import { SidePanelRecordTableFilterSubPage } from '@/side-panel/pages/page-layout/components/record-table-settings/SidePanelRecordTableFilterSubPage';
import { PageLayoutSidePanelTargetContext } from '@/side-panel/pages/page-layout/contexts/PageLayoutSidePanelTargetContext';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { FeatureFlagKey, PageLayoutType } from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const { pageLayoutId } = RECORD_TABLE_WIDGET_SETTINGS_STORY_DATA;
const draftState = pageLayoutDraftComponentState.atomFamily({
  instanceId: pageLayoutId,
});

const meta: Meta<typeof SidePanelRecordTableFilterSubPage> = {
  title:
    'Modules/SidePanel/PageLayout/SidePanelRecordTableFilterSubPage/DashboardFilter',
  component: SidePanelRecordTableFilterSubPage,
  decorators: [
    (Story) => (
      <SidePanelPageComponentInstanceContext.Provider
        value={{ instanceId: pageLayoutId }}
      >
        <PageLayoutSidePanelTargetContext.Provider
          value={{
            pageLayoutId,
            targetRecordIdentifier: {
              targetObjectNameSingular: 'opportunity',
              id: 'record-table-widget-story-record',
            },
          }}
        >
          <Story />
        </PageLayoutSidePanelTargetContext.Provider>
      </SidePanelPageComponentInstanceContext.Provider>
    ),
    ComponentDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: { container: { width: 900, height: 500 } },
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
      ],
    });
    initializeRecordTableWidgetSettingsStory();
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const DashboardRuleCanConnect: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add filter' }),
    );

    await canvas.findByText('Where');
    await canvas.findByRole('button', { name: 'Connect dashboard filter' });
  },
};

export const RecordPageRuleCannotConnect: Story = {
  beforeEach: () => {
    jotaiStore.set(draftState, {
      ...jotaiStore.get(draftState),
      type: PageLayoutType.RECORD_PAGE,
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add filter' }),
    );

    await canvas.findByText('Where');
    expect(
      canvas.queryByRole('button', { name: 'Connect dashboard filter' }),
    ).not.toBeInTheDocument();
  },
};
