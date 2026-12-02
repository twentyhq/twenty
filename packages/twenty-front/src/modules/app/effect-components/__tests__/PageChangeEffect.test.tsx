import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, waitFor } from '@testing-library/react';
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
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import {
  type SidePanelNavigationStackItem,
  sidePanelNavigationStackState,
} from '@/side-panel/states/sidePanelNavigationStackState';
import { PageFocusId } from '@/types/PageFocusId';
import { currentGlobalHotkeysConfigSelector } from '@/ui/utilities/focus/states/currentGlobalHotkeysConfigSelector';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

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

const renderPageChangeEffect = () => {
  const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <BaseWrapper>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/object/company/company-record-id']}>
          <WorkspaceRouteObjectsContext.Provider value={[]}>
            {children}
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
    </>,
    { wrapper },
  );
};

const renderSettingsPage = async ({
  isCustomizableSidebarEnabled,
}: {
  isCustomizableSidebarEnabled: boolean;
}) => {
  renderPageChangeEffect();

  act(() => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        {
          key: FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
          value: isCustomizableSidebarEnabled,
        },
      ],
    });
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

  it('keeps the layout editor open while its record is in either pane', () => {
    renderPageChangeEffect();
    openSidePanelWith([WIDGET_SETTINGS_PAGE]);

    act(() =>
      navigateMainPage?.(
        '/objects/people/split/object/company/company-record-id',
      ),
    );

    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
    expect(jotaiStore.get(sidePanelNavigationStackState.atom)).toEqual([
      WIDGET_SETTINGS_PAGE,
    ]);

    act(() =>
      navigateMainPage?.(
        '/objects/people/split/object/company/another-company',
      ),
    );

    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  });

  it('keeps the action editor with its pane when the other pane navigates', () => {
    renderPageChangeEffect();
    act(() => navigateMainPage?.('/object/company/a/split/objects/people'));
    openSidePanelWith([
      {
        page: SidePanelPages.CommandMenuEdit,
        pageTitle: 'Edit actions',
        pageIcon: IconSettings,
        pageId: 'edit-actions',
        commandMenuEditPane: 'second',
      },
    ]);

    act(() => navigateMainPage?.('/object/company/b/split/objects/people'));
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);

    act(() => navigateMainPage?.('/object/company/b/split/objects/companies'));
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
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

  it.each([
    { isCustomizableSidebarEnabled: true, isSidePanelOpened: true },
    { isCustomizableSidebarEnabled: false, isSidePanelOpened: false },
  ])(
    'should open the command menu with Cmd+K on settings only with the customizable sidebar (enabled: $isCustomizableSidebarEnabled)',
    async ({ isCustomizableSidebarEnabled, isSidePanelOpened }) => {
      await renderSettingsPage({ isCustomizableSidebarEnabled });

      await userEvent.keyboard('{Meta>}k{/Meta}');

      await waitFor(() => {
        expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(
          isSidePanelOpened,
        );
      });
    },
  );

  it.each([
    { key: '/', page: SidePanelPages.SearchRecords },
    { key: '@', page: SidePanelPages.AskAI },
  ])(
    'should open $page with $key on settings with the customizable sidebar',
    async ({ key, page }) => {
      await renderSettingsPage({ isCustomizableSidebarEnabled: true });

      await userEvent.keyboard(key);

      await waitFor(() => {
        expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
      });
      expect(
        jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)?.page,
      ).toBe(page);
    },
  );

  it('should not open the side panel with / or @ on settings without the customizable sidebar', async () => {
    await renderSettingsPage({ isCustomizableSidebarEnabled: false });

    await userEvent.keyboard('/@');

    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  });

  it('should type / and @ into a settings field instead of opening the side panel', async () => {
    await renderSettingsPage({ isCustomizableSidebarEnabled: true });

    const input = document.createElement('input');
    document.body.appendChild(input);

    await userEvent.click(input);
    await userEvent.keyboard('jane@acme.com/path');

    expect(input).toHaveValue('jane@acme.com/path');
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);

    input.remove();
  });
});
