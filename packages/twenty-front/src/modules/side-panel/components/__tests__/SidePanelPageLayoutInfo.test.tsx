import { CancelDashboardSingleRecordCommand } from '@/command-menu-item/engine-command/record/single-record/dashboard/components/CancelDashboardSingleRecordCommand';
import { SaveDashboardSingleRecordCommand } from '@/command-menu-item/engine-command/record/single-record/dashboard/components/SaveDashboardSingleRecordCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { PAGE_LAYOUT_TEST_INSTANCE_ID } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { pageLayoutTabSettingsOpenTabIdComponentState } from '@/page-layout/states/pageLayoutTabSettingsOpenTabIdComponentState';
import {
  makeDraft,
  makeTab,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { SidePanelPageLayoutInfo } from '@/side-panel/components/SidePanelPageLayoutInfo';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelShouldFocusTitleInputComponentState } from '@/side-panel/states/sidePanelShouldFocusTitleInputComponentState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPerspective } from 'twenty-ui/icon';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const SIDE_PANEL_PAGE_ID = 'tab-settings-page';
const mockUpdatePageLayout = jest.fn();

jest.mock(
  '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi',
  () => ({
    useHeadlessCommandContextApi: () => ({
      selectedRecords: [
        {
          id: 'dashboard-id',
          pageLayoutId: '20202020-f244-4ae0-906b-78958aa07642',
        },
      ],
    }),
  }),
);

jest.mock('@/page-layout/hooks/useUpdatePageLayoutWithTabsAndWidgets', () => ({
  useUpdatePageLayoutWithTabsAndWidgets: () => ({
    updatePageLayoutWithTabsAndWidgets: mockUpdatePageLayout,
  }),
}));

const instanceId = PAGE_LAYOUT_TEST_INSTANCE_ID;
const draftAtom = pageLayoutDraftComponentState.atomFamily({ instanceId });
const isInEditModeAtom = isDashboardInEditModeComponentState.atomFamily({
  instanceId,
});

const DashboardWithNewTab = () => {
  const [command, setCommand] = useState<'save' | 'cancel'>();

  return (
    <I18nProvider i18n={i18n}>
      <button onClick={() => setCommand('cancel')}>Cancel</button>
      <button onClick={() => setCommand('save')}>Save</button>
      <SidePanelPageLayoutInfo pageLayoutId={instanceId} />
      <CommandComponentInstanceContext.Provider
        value={{ instanceId: 'dashboard-command' }}
      >
        {command === 'cancel' && <CancelDashboardSingleRecordCommand />}
        {command === 'save' && <SaveDashboardSingleRecordCommand />}
      </CommandComponentInstanceContext.Provider>
    </I18nProvider>
  );
};

const renderDashboardWithNewTab = () => {
  const persistedTab = makeTab('persisted-tab', []);
  const draft = {
    ...makeDraft([persistedTab, makeTab('new-tab', [], 1)]),
    id: instanceId,
    type: PageLayoutType.DASHBOARD,
  };
  const persistedPageLayout: PageLayout = {
    ...draft,
    applicationId: '',
    universalIdentifier: instanceId,
    isSystemSideEffect: false,
    width: PageLayoutWidth.WIDE,
    tabs: [persistedTab],
    createdAt: MOCKED_DATE,
    updatedAt: MOCKED_DATE,
  };

  render(<DashboardWithNewTab />, {
    wrapper: getJestMetadataAndApolloMocksWrapper({
      apolloMocks: [],
      onInitializeJotaiStore: (store) => {
        store.set(
          pageLayoutPersistedComponentState.atomFamily({ instanceId }),
          persistedPageLayout,
        );
        store.set(draftAtom, draft);
        store.set(isInEditModeAtom, true);
        store.set(
          pageLayoutTabSettingsOpenTabIdComponentState.atomFamily({
            instanceId,
          }),
          'new-tab',
        );
        store.set(sidePanelNavigationStackState.atom, [
          {
            page: SidePanelPages.PageLayoutTabSettings,
            pageTitle: 'Tab',
            pageIcon: IconPerspective,
            pageId: SIDE_PANEL_PAGE_ID,
            pageLayoutSidePanelTarget: {
              pageLayoutId: instanceId,
              targetRecordIdentifier: {
                id: 'dashboard-id',
                targetObjectNameSingular: 'dashboard',
              },
            },
          },
        ]);
        store.set(
          sidePanelShouldFocusTitleInputComponentState.atomFamily({
            instanceId: SIDE_PANEL_PAGE_ID,
          }),
          true,
        );
      },
    }),
  });
};

describe('leaving the focused title of a new dashboard tab', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdatePageLayout.mockResolvedValue({
      status: 'successful',
      response: {},
    });
  });

  it('saves the dashboard with the typed title in one click on Save', async () => {
    const user = userEvent.setup();
    renderDashboardWithNewTab();

    expect(await screen.findByRole('textbox')).toHaveFocus();
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Revenue');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(jotaiStore.get(isInEditModeAtom)).toBe(false));
    expect(mockUpdatePageLayout).toHaveBeenCalledTimes(1);
    expect(mockUpdatePageLayout).toHaveBeenCalledWith(
      instanceId,
      expect.objectContaining({
        tabs: [
          expect.objectContaining({ id: 'persisted-tab' }),
          expect.objectContaining({ id: 'new-tab', title: 'Revenue' }),
        ],
      }),
    );
  });

  it('discards the new tab and its typed title in one click on Cancel', async () => {
    const user = userEvent.setup();
    renderDashboardWithNewTab();

    expect(await screen.findByRole('textbox')).toHaveFocus();
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Revenue');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(jotaiStore.get(isInEditModeAtom)).toBe(false));
    expect(jotaiStore.get(draftAtom).tabs.map(({ id }) => id)).toEqual([
      'persisted-tab',
    ]);
    expect(mockUpdatePageLayout).not.toHaveBeenCalled();
  });
});
