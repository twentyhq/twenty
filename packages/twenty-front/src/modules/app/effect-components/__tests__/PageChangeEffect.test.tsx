import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { SidePanelPages } from 'twenty-shared/types';
import { IconSettings } from 'twenty-ui/icon';

import { PageChangeEffect } from '@/app/effect-components/PageChangeEffect';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useCommandMenuHotKeys } from '@/command-menu/hooks/useCommandMenuHotKeys';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useResetFocusStackToRecordIndex } from '@/object-record/record-index/hooks/useResetFocusStackToRecordIndex';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';
import { RecordSelectionEscapeHotkeyEffect } from '@/object-record/record-selection/components/RecordSelectionEscapeHotkeyEffect';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { isTitleCellInEditModeComponentState } from '@/object-record/record-title-cell/states/isTitleCellInEditModeComponentState';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { RecordTitleCellContainerType } from '@/object-record/record-title-cell/types/RecordTitleCellContainerType';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { setPanePagePointers } from '@/pane-page/utils/setPanePagePointers';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import {
  type SidePanelNavigationStackItem,
  sidePanelNavigationStackState,
} from '@/side-panel/states/sidePanelNavigationStackState';
import { PageFocusId } from '@/types/PageFocusId';
import { currentGlobalHotkeysConfigSelector } from '@/ui/utilities/focus/states/currentGlobalHotkeysConfigSelector';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';

jest.mock('@/app/hooks/usePageChangeEffectNavigateLocation', () => ({
  usePageChangeEffectNavigateLocation: () => undefined,
}));

const WIDGET_SETTINGS_PAGE: SidePanelNavigationStackItem = {
  page: SidePanelPages.PageLayoutWidgetSettings,
  pageTitle: 'Widget',
  pageIcon: IconSettings,
  pageId: 'widget-settings-page-id',
  pageLayoutSidePanelTarget: {
    pageLayoutId: 'company-page-layout-id',
    targetRecordIdentifier: {
      id: 'company-record-id',
      targetObjectNameSingular: 'company',
    },
  },
};

const RECORD_PAGE: SidePanelNavigationStackItem = {
  page: SidePanelPages.RoutedPage,
  pageTitle: 'Person',
  pageIcon: IconSettings,
  pageId: 'record-page-id',
  routedLocation: {
    pathname: '/object/person/person-record-id',
    search: '',
    hash: '',
    state: null,
    key: 'record-page',
  },
};

let navigateMainPage: ((path: string) => void) | undefined;

const MainPageNavigatorEffect = () => {
  const navigate = useNavigate();

  navigateMainPage = navigate;

  return null;
};

const CommandMenuHotKeysEffect = () => {
  useCommandMenuHotKeys();

  return null;
};

const SELECTED_RECORD_ID = 'person-record-id';

const getIsRecordSelectedAtom = (recordIndexId: string) =>
  isRecordSelectedComponentFamilyState.atomFamily({
    instanceId: recordIndexId,
    familyKey: SELECTED_RECORD_ID,
  });

const selectRecordInList = (recordIndexId: string) => {
  jotaiStore.set(
    recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
      instanceId: recordIndexId,
      familyKey: NO_RECORD_GROUP_FAMILY_KEY,
    }),
    [SELECTED_RECORD_ID],
  );
  jotaiStore.set(getIsRecordSelectedAtom(recordIndexId), true);
};

const resetPanePagePointers = () => {
  jotaiStore.set(focusedPanePositionState.atom, 'first');
  ['first', 'second', MAIN_CONTEXT_STORE_INSTANCE_ID].forEach(
    (contextStoreInstanceId) =>
      jotaiStore.set(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          contextStoreInstanceId,
        ),
        null,
      ),
  );
};

const getPaneListId = (panePageId: string) =>
  getPanePageRecordIndexId({ objectNamePlural: '', viewId: '', panePageId });

const PaneListEscapeHotkey = () => {
  const recordIndexId = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
  );

  return (
    <RecordSelectionComponentInstanceContext.Provider
      value={{ instanceId: recordIndexId }}
    >
      <RecordSelectionEscapeHotkeyEffect />
    </RecordSelectionComponentInstanceContext.Provider>
  );
};

type PaneListProps = {
  panePosition: PanePosition;
};

const PaneList = ({ panePosition }: PaneListProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={{ instanceId: panePosition }}
  >
    <PaneListEscapeHotkey />
  </ContextStoreComponentInstanceContext.Provider>
);

const TABLE_OUTSIDE_PANE_FOCUS_RESET_LABEL = 'Leave the table outside a pane';

const TableOutsidePaneFocusResetButton = () => {
  const { resetFocusStackToRecordIndex } = useResetFocusStackToRecordIndex();

  return (
    <button onClick={() => resetFocusStackToRecordIndex()}>
      {TABLE_OUTSIDE_PANE_FOCUS_RESET_LABEL}
    </button>
  );
};

const renderPageChangeEffect = (lists?: ReactNode) => {
  const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <BaseWrapper>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/object/company/company-record-id']}>
          <WorkspaceRouteObjectsContext.Provider value={[]}>
            <ContextStoreComponentInstanceContext.Provider
              value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
            >
              {children}
            </ContextStoreComponentInstanceContext.Provider>
            <MainPageNavigatorEffect />
          </WorkspaceRouteObjectsContext.Provider>
        </MemoryRouter>
      </I18nProvider>
    </BaseWrapper>
  );

  render(
    <>
      <PageChangeEffect />
      <CommandMenuHotKeysEffect />
      {lists}
    </>,
    { wrapper },
  );
};

const renderSettingsPage = async () => {
  renderPageChangeEffect();

  act(() => {
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  });
  act(() => navigateMainPage?.('/settings/profile'));
  await waitFor(() => {
    expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
      PageFocusId.Settings,
    );
  });
};

const openSidePanelWith = (
  sidePanelNavigationStack: SidePanelNavigationStackItem[],
) => {
  act(() => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);
    jotaiStore.set(
      sidePanelNavigationStackState.atom,
      sidePanelNavigationStack,
    );
  });
};

describe('PageChangeEffect', () => {
  it('should close a page layout page when leaving the page it edits', async () => {
    renderPageChangeEffect();
    openSidePanelWith([WIDGET_SETTINGS_PAGE]);

    act(() => navigateMainPage?.('/objects/people'));

    await waitFor(() => {
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
    });
  });

  it('should drop page layout pages from a panel that stays open when leaving the page they edit', async () => {
    renderPageChangeEffect();
    openSidePanelWith([WIDGET_SETTINGS_PAGE, RECORD_PAGE]);

    act(() => navigateMainPage?.('/objects/people'));

    await waitFor(() => {
      expect(jotaiStore.get(sidePanelNavigationStackState.atom)).toEqual([
        RECORD_PAGE,
      ]);
    });
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
  });

  it.each(['/workflows', '/agents'])(
    'should give %s global hotkeys back when coming from settings',
    async (corePagePath) => {
      renderPageChangeEffect();

      act(() => navigateMainPage?.('/settings/profile'));
      await waitFor(() => {
        expect(
          jotaiStore.get(currentGlobalHotkeysConfigSelector.atom)
            .enableGlobalHotkeysConflictingWithKeyboard,
        ).toBe(false);
      });

      act(() => navigateMainPage?.(corePagePath));

      await waitFor(() => {
        expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
          PageFocusId.RecordIndex,
        );
      });
      expect(
        jotaiStore.get(currentGlobalHotkeysConfigSelector.atom)
          .enableGlobalHotkeysConflictingWithKeyboard,
      ).toBe(true);
    },
  );

  it('should let the inbox use global hotkeys when coming from settings', async () => {
    renderPageChangeEffect();

    act(() => navigateMainPage?.('/settings/profile'));
    await waitFor(() => {
      expect(
        jotaiStore.get(currentGlobalHotkeysConfigSelector.atom)
          .enableGlobalHotkeysConflictingWithKeyboard,
      ).toBe(false);
    });

    act(() => navigateMainPage?.('/inbox'));

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.AiChatInbox,
      );
    });
    expect(
      jotaiStore.get(currentGlobalHotkeysConfigSelector.atom)
        .enableGlobalHotkeysConflictingWithKeyboard,
    ).toBe(true);
  });

  it('should keep what is focused over the inbox when moving between chats', async () => {
    renderPageChangeEffect();

    act(() => navigateMainPage?.('/inbox'));
    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.AiChatInbox,
      );
    });

    act(() => {
      jotaiStore.set(focusStackState.atom, [
        ...jotaiStore.get(focusStackState.atom),
        {
          focusId: 'chat-menu',
          componentInstance: {
            componentType: FocusComponentType.DROPDOWN,
            componentInstanceId: 'chat-menu',
          },
          globalHotkeysConfig: {
            enableGlobalHotkeysWithModifiers: true,
            enableGlobalHotkeysConflictingWithKeyboard: false,
          },
        },
      ]);
    });
    act(() =>
      navigateMainPage?.('/inbox/6f1c2b0e-7a4d-4e8b-9c3f-2d5a1b8e7c60'),
    );

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        'chat-menu',
      );
    });
  });

  it('should give the inbox global hotkeys back once a panel kept open from settings closes', async () => {
    renderPageChangeEffect();

    act(() => navigateMainPage?.('/settings/profile'));
    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.Settings,
      );
    });

    const sidePanelFocusStackItem = {
      focusId: 'side-panel',
      componentInstance: {
        componentType: FocusComponentType.SIDE_PANEL,
        componentInstanceId: 'side-panel',
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysWithModifiers: true,
        enableGlobalHotkeysConflictingWithKeyboard: false,
      },
    };

    openSidePanelWith([RECORD_PAGE]);
    act(() => {
      jotaiStore.set(focusStackState.atom, [
        ...jotaiStore.get(focusStackState.atom),
        sidePanelFocusStackItem,
      ]);
    });
    act(() => navigateMainPage?.('/inbox'));

    await waitFor(() => {
      expect(
        jotaiStore.get(focusStackState.atom).map(({ focusId }) => focusId),
      ).toEqual([PageFocusId.AiChatInbox, 'side-panel']);
    });

    act(() => {
      jotaiStore.set(
        focusStackState.atom,
        jotaiStore
          .get(focusStackState.atom)
          .filter(({ focusId }) => focusId !== 'side-panel'),
      );
    });

    expect(
      jotaiStore.get(currentGlobalHotkeysConfigSelector.atom)
        .enableGlobalHotkeysConflictingWithKeyboard,
    ).toBe(true);
  });

  it('should keep the record selection when opening the command menu with Cmd+K', async () => {
    const viewId = 'people-view-id';
    const recordId = 'person-record-id';
    const recordIndexId = getRecordIndexIdFromObjectNamePluralAndViewId(
      'people',
      viewId,
    );
    const isRecordSelectedAtom =
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId: recordIndexId,
        familyKey: recordId,
      });

    renderPageChangeEffect();

    act(() => navigateMainPage?.(`/objects/people?viewId=${viewId}`));
    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.RecordIndex,
      );
    });

    act(() => {
      jotaiStore.set(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
        viewId,
      );
      jotaiStore.set(
        recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
          instanceId: recordIndexId,
          familyKey: NO_RECORD_GROUP_FAMILY_KEY,
        }),
        [recordId],
      );
    });

    act(() => {
      jotaiStore.set(isRecordSelectedAtom, true);
    });

    await userEvent.keyboard('{Meta>}k{/Meta}');

    await waitFor(() => {
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
    });
    expect(jotaiStore.get(isRecordSelectedAtom)).toBe(true);
  });

  it('should open the command menu with Cmd+K on settings', async () => {
    await renderSettingsPage();

    await userEvent.keyboard('{Meta>}k{/Meta}');

    await waitFor(() => {
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
    });
  });

  it.each([
    { key: '/', page: SidePanelPages.SearchRecords },
    { key: '@', page: SidePanelPages.AskAI },
  ])('should open $page with $key on settings', async ({ key, page }) => {
    await renderSettingsPage();

    await userEvent.keyboard(key);

    await waitFor(() => {
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
    });
    expect(
      jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)?.page,
    ).toBe(page);
  });

  it('should give the list its hotkeys on a split URL', async () => {
    renderPageChangeEffect();

    act(() =>
      navigateMainPage?.('/objects/people/split/object/person/person-id'),
    );

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.RecordIndex,
      );
    });
  });

  it('should give the record its hotkeys once its pane is focused', async () => {
    const openDropdownFocusStackItem = {
      focusId: 'open-dropdown',
      componentInstance: {
        componentType: FocusComponentType.DROPDOWN,
        componentInstanceId: 'open-dropdown',
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysWithModifiers: true,
        enableGlobalHotkeysConflictingWithKeyboard: false,
      },
    };

    renderPageChangeEffect();

    act(() =>
      navigateMainPage?.('/objects/people/split/object/person/person-id'),
    );
    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        PageFocusId.RecordIndex,
      );
    });

    act(() => {
      jotaiStore.set(focusStackState.atom, [
        ...jotaiStore.get(focusStackState.atom),
        openDropdownFocusStackItem,
      ]);
      jotaiStore.set(focusedPanePositionState.atom, 'second');
    });

    await waitFor(() => {
      expect(
        jotaiStore.get(focusStackState.atom).map(({ focusId }) => focusId),
      ).toEqual([PageFocusId.RecordShowPage, 'open-dropdown']);
    });

    act(() => {
      jotaiStore.set(focusedPanePositionState.atom, 'first');
    });
  });

  it('should keep the list hotkeys on the focused pane page', async () => {
    const panePageIds = {
      first: 'people-page-id',
      second: 'people-page-id-in-second-pane',
    };
    const restoredSecondPanePageId = 'page-id-restored-by-a-history-jump';
    const splitViewPathname = '/objects/people/split/objects/people';

    renderPageChangeEffect(
      <>
        <PaneList panePosition="first" />
        <PaneList panePosition="second" />
      </>,
    );

    act(() => {
      jotaiStore.set(panePageHistoryState.atom, {
        entries: [
          {
            locationKey: 'split-view',
            pathname: splitViewPathname,
            search: '',
            hash: '',
            panePageIds,
          },
        ],
        currentEntryIndex: 0,
      });
      setPanePagePointers({ store: jotaiStore, panePageIds });
      selectRecordInList(getPaneListId(panePageIds.first));
      selectRecordInList(getPaneListId(panePageIds.second));
      selectRecordInList(getPaneListId(restoredSecondPanePageId));
    });
    act(() => navigateMainPage?.(splitViewPathname));

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        `${PageFocusId.RecordIndex}-${panePageIds.first}`,
      );
    });

    act(() =>
      setFocusedPanePosition({ store: jotaiStore, panePosition: 'second' }),
    );

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        `${PageFocusId.RecordIndex}-${panePageIds.second}`,
      );
    });

    await userEvent.keyboard('{Escape}');

    expect(
      jotaiStore.get(
        getIsRecordSelectedAtom(getPaneListId(panePageIds.second)),
      ),
    ).toBe(false);
    expect(
      jotaiStore.get(getIsRecordSelectedAtom(getPaneListId(panePageIds.first))),
    ).toBe(true);

    act(() =>
      setPanePagePointers({
        store: jotaiStore,
        panePageIds: {
          first: panePageIds.first,
          second: restoredSecondPanePageId,
        },
      }),
    );

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        `${PageFocusId.RecordIndex}-${restoredSecondPanePageId}`,
      );
    });

    await userEvent.keyboard('{Escape}');

    expect(
      jotaiStore.get(
        getIsRecordSelectedAtom(getPaneListId(restoredSecondPanePageId)),
      ),
    ).toBe(false);
    expect(
      jotaiStore.get(getIsRecordSelectedAtom(getPaneListId(panePageIds.first))),
    ).toBe(true);

    act(resetPanePagePointers);
  });

  it('should keep the list hotkeys when a table outside a pane resets the focus', async () => {
    const panePageIds = { first: 'people-page-id', second: null };

    renderPageChangeEffect(
      <>
        <PaneList panePosition="first" />
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: 'side-panel-table' }}
        >
          <TableOutsidePaneFocusResetButton />
        </ContextStoreComponentInstanceContext.Provider>
      </>,
    );

    act(() => {
      setPanePagePointers({ store: jotaiStore, panePageIds });
      selectRecordInList(getPaneListId(panePageIds.first));
    });
    act(() => navigateMainPage?.('/objects/people'));

    await waitFor(() => {
      expect(jotaiStore.get(focusStackState.atom).at(-1)?.focusId).toBe(
        `${PageFocusId.RecordIndex}-${panePageIds.first}`,
      );
    });

    await userEvent.click(
      screen.getByRole('button', {
        name: TABLE_OUTSIDE_PANE_FOCUS_RESET_LABEL,
      }),
    );

    await userEvent.keyboard('{Escape}');

    expect(
      jotaiStore.get(getIsRecordSelectedAtom(getPaneListId(panePageIds.first))),
    ).toBe(false);

    act(resetPanePagePointers);
  });

  it('should open the title of a new record shown in the second pane', async () => {
    const newRecordTitleCellToOpen = {
      recordId: 'new-person-id',
      fieldName: 'name',
    };

    renderPageChangeEffect();

    act(() => {
      jotaiStore.set(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily('second'),
        'second-pane-page-id',
      );
      jotaiStore.set(
        newRecordTitleCellToOpenState.atom,
        newRecordTitleCellToOpen,
      );
    });
    act(() =>
      navigateMainPage?.('/objects/people/split/object/person/new-person-id'),
    );

    await waitFor(() => {
      expect(
        jotaiStore.get(
          isTitleCellInEditModeComponentState.atomFamily({
            instanceId: getPanePageScopedId({
              id: getRecordFieldInputInstanceId({
                ...newRecordTitleCellToOpen,
                prefix: RecordTitleCellContainerType.PageHeader,
              }),
              panePageId: 'second-pane-page-id',
            }),
          }),
        ),
      ).toBe(true);
    });
    expect(jotaiStore.get(newRecordTitleCellToOpenState.atom)).toBeNull();

    act(() => {
      jotaiStore.set(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily('second'),
        null,
      );
    });
  });

  it('should type / and @ into a settings field instead of opening the side panel', async () => {
    await renderSettingsPage();

    const input = document.createElement('input');
    document.body.appendChild(input);

    await userEvent.click(input);
    await userEvent.keyboard('jane@acme.com/path');

    expect(input).toHaveValue('jane@acme.com/path');
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);

    input.remove();
  });
});
