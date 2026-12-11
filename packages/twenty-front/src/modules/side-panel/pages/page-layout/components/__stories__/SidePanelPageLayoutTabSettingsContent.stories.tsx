import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { activeCustomizationPageLayoutIdsState } from '@/layout-customization/states/activeCustomizationPageLayoutIdsState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { PageLayoutTabListEffect } from '@/page-layout/components/PageLayoutTabListEffect';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { pageLayoutTabSettingsOpenTabIdComponentState } from '@/page-layout/states/pageLayoutTabSettingsOpenTabIdComponentState';
import {
  makeDraft,
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { getIsFirstTabPinned } from '@/page-layout/utils/getIsFirstTabPinned';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { getTabsByDisplayMode } from '@/page-layout/utils/getTabsByDisplayMode';
import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { SIDE_PANEL_SELECTABLE_LIST_ID } from '@/side-panel/constants/SidePanelSelectableListId';
import { SidePanelPageLayoutTabSettingsContent } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutTabSettingsContent';
import { TAB_SETTINGS_SELECTABLE_ITEM_IDS } from '@/side-panel/pages/page-layout/constants/settings/TabSettingsSelectableItemIds';
import { selectedItemIdComponentState } from '@/ui/layout/selectable-list/states/selectedItemIdComponentState';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const PAGE_LAYOUT_ID = 'tab-settings-story';
const RECORD_ID = 'record-id';
const TAB_LIST_INSTANCE_ID = getTabListInstanceIdFromPageLayoutAndRecord({
  pageLayoutId: PAGE_LAYOUT_ID,
  layoutType: PageLayoutType.RECORD_PAGE,
  targetRecordIdentifier: {
    id: RECORD_ID,
    targetObjectNameSingular: 'company',
  },
});

const TabSelectionPreview = () => {
  const { hash } = useLocation();
  const isInEditMode = useAtomStateValue(isLayoutCustomizationModeEnabledState);
  const { cancel } = useCancelLayoutCustomization();
  const isMobile = useIsMobile();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    PAGE_LAYOUT_ID,
  );
  const activeTabId = useAtomComponentStateValue(activeTabIdComponentState);
  const { tabsToRenderInTabList, pinnedLeftTab } = getTabsByDisplayMode({
    tabs: pageLayoutDraft.tabs,
    pageLayoutType: pageLayoutDraft.type,
    isMobile,
    isInSidePanel: false,
    isInSplitView: false,
    isFirstTabPinned: getIsFirstTabPinned(pageLayoutDraft),
  });

  return (
    <>
      <PageLayoutTabListEffect
        isInEditMode={isInEditMode}
        tabs={tabsToRenderInTabList}
        componentInstanceId={TAB_LIST_INSTANCE_ID}
      />
      <output aria-label="Current tab URL">{hash}</output>
      <output aria-label="Active tab">{activeTabId}</output>
      <output aria-label="Pinned tab">{pinnedLeftTab?.title ?? 'none'}</output>
      <button onClick={cancel}>Cancel</button>
    </>
  );
};

const meta: Meta<typeof SidePanelPageLayoutTabSettingsContent> = {
  title: 'Modules/SidePanel/PageLayout/SidePanelPageLayoutTabSettingsContent',
  component: SidePanelPageLayoutTabSettingsContent,
  args: { pageLayoutId: PAGE_LAYOUT_ID, recordId: RECORD_ID },
  beforeEach: ({ parameters }) => {
    const pageLayoutDraft = {
      ...makeDraft([
        makeTab(
          'home',
          parameters.singleWidget ? [makeWidget('home-widget', 0, 'home')] : [],
          0,
        ),
        makeTab('timeline', [], 1),
      ]),
      id: PAGE_LAYOUT_ID,
    };

    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
      pageLayoutDraft,
    );
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      {
        ...pageLayoutDraft,
        isFirstTabPinned: true,
        width: PageLayoutWidth.WIDE,
        applicationId: '',
        universalIdentifier: PAGE_LAYOUT_ID,
        isSystemSideEffect: false,
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      },
    );
    jotaiStore.set(activeCustomizationPageLayoutIdsState.atom, [
      PAGE_LAYOUT_ID,
    ]);
    jotaiStore.set(isLayoutCustomizationModeEnabledState.atom, true);
    jotaiStore.set(
      activeTabIdComponentState.atomFamily({
        instanceId: TAB_LIST_INSTANCE_ID,
      }),
      'timeline',
    );
    jotaiStore.set(
      pageLayoutTabSettingsOpenTabIdComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      'home',
    );
    jotaiStore.set(focusStackState.atom, [
      {
        focusId: SIDE_PANEL_FOCUS_ID,
        componentInstance: {
          componentType: FocusComponentType.SIDE_PANEL,
          componentInstanceId: SIDE_PANEL_FOCUS_ID,
        },
        globalHotkeysConfig: {
          enableGlobalHotkeysWithModifiers: true,
          enableGlobalHotkeysConflictingWithKeyboard: true,
        },
      },
    ]);
  },
  decorators: [
    ToastDecorator,
    (Story, { parameters }) => (
      <MemoryRouter
        initialEntries={[
          `/object/company/${RECORD_ID}${parameters.initialHash ?? ''}`,
        ]}
      >
        <LayoutRenderingProvider
          value={{
            layoutType: PageLayoutType.RECORD_PAGE,
            targetRecordIdentifier: {
              id: RECORD_ID,
              targetObjectNameSingular: 'company',
            },
          }}
        >
          <TabListComponentInstanceContext.Provider
            value={{ instanceId: TAB_LIST_INSTANCE_ID }}
          >
            <Story />
            <TabSelectionPreview />
          </TabListComponentInstanceContext.Provider>
        </LayoutRenderingProvider>
      </MemoryRouter>
    ),
  ],
  play: async ({ canvasElement, parameters }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Unpin tab'));

    expect(await canvas.findByText('Pin tab')).toBeVisible();

    expect(
      jotaiStore.get(
        pageLayoutDraftComponentState.atomFamily({
          instanceId: PAGE_LAYOUT_ID,
        }),
      ).isFirstTabPinned,
    ).toBe(false);
    expect(
      jotaiStore.get(
        activeTabIdComponentState.atomFamily({
          instanceId: TAB_LIST_INSTANCE_ID,
        }),
      ),
    ).toBe('home');
    expect(
      canvas.getByRole('status', { name: 'Current tab URL' }),
    ).toHaveTextContent('#home');

    if (parameters.cancelAfterUnpin) {
      await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(
          canvas.getByRole('status', { name: 'Pinned tab' }),
        ).toHaveTextContent('home');
        expect(
          canvas.getByRole('status', { name: 'Active tab' }),
        ).toHaveTextContent('timeline');
        expect(
          canvas.getByRole('status', { name: 'Current tab URL' }),
        ).toHaveTextContent('#timeline');
      });
      expect(jotaiStore.get(isLayoutCustomizationModeEnabledState.atom)).toBe(
        false,
      );
    }
  },
};

export default meta;
type Story = StoryObj<typeof SidePanelPageLayoutTabSettingsContent>;

export const Regular: Story = {};

export const RegularWithPreviousTabHash: Story = {
  parameters: { initialHash: '#timeline' },
};

export const SingleWidget: Story = {
  parameters: { singleWidget: true },
};

export const SingleWidgetWithPreviousTabHash: Story = {
  parameters: { singleWidget: true, initialHash: '#timeline' },
};

export const RegularUnpinThenCancel: Story = {
  parameters: { cancelAfterUnpin: true, initialHash: '#timeline' },
};

export const SingleWidgetUnpinThenCancel: Story = {
  parameters: {
    singleWidget: true,
    cancelAfterUnpin: true,
    initialHash: '#timeline',
  },
};

export const SingleWidgetVisibility: Story = {
  parameters: { singleWidget: true },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const trigger = await body.findByRole('button', {
      name: /^Visibility restriction/,
    });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    expect(
      await body.findByRole('option', { name: 'Any device' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      jotaiStore.get(
        selectedItemIdComponentState.atomFamily({
          instanceId: SIDE_PANEL_SELECTABLE_LIST_ID,
        }),
      ),
    ).toBe(TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION);
    await userEvent.click(body.getByRole('option', { name: 'Mobile' }));
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveFocus();
    });
    expect(
      jotaiStore.get(
        pageLayoutDraftComponentState.atomFamily({
          instanceId: PAGE_LAYOUT_ID,
        }),
      ).tabs[0].widgets[0].conditionalAvailability,
    ).toEqual(buildDeviceConditionalEvaluationNode('MOBILE'));
    await userEvent.click(trigger);
    expect(await body.findByRole('option', { name: 'Mobile' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.keyboard('{Escape}');
  },
};
