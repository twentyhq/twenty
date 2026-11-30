import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ContextStorePageType } from 'twenty-shared/types';
import { messages } from '~/locales/generated/en';
import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';

import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { useCoreObjectsCommands } from '@/object-core/commands/hooks/useCoreObjectsCommands';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';
import { coreWorkflowsSelectionState } from '@/object-core/workflows/states/coreWorkflowsSelectionState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockHasPermission = jest.fn();

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => mockHasPermission(),
}));

let mockInitialEntry = '/command-menu';

let mockCommandMenuContextApi = {
  ...EMPTY_COMMAND_MENU_CONTEXT_API,
  coreObjectName: 'workflow' as const,
};

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <MockedProvider mocks={[]}>
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={[mockInitialEntry]}>
          <CommandMenuContext.Provider
            value={{
              displayType: 'listItem',
              containerType: CommandMenuItemContainerType.CommandMenuList,
              isInPreviewMode: false,
              commandMenuItems: [],
              commandMenuContextApi: mockCommandMenuContextApi,
            }}
          >
            {children}
          </CommandMenuContext.Provider>
        </MemoryRouter>
      </I18nProvider>
    </JotaiProvider>
  </MockedProvider>
);

const renderCommands = () => {
  const rendered = renderHook(useCoreObjectsCommands, { wrapper: Wrapper });
  act(() =>
    jotaiStore.set(coreWorkflowsSelectionState.atom, {
      filterSettings: jotaiStore.get(coreWorkflowsFilterSettingsState.atom),
      rowIds: ['8c9a3708-5674-4e1b-a9b9-4f0dacb26c15'],
    }),
  );
  return rendered;
};

describe('useCoreObjectsCommands', () => {
  beforeEach(() => {
    mockCommandMenuContextApi = {
      ...EMPTY_COMMAND_MENU_CONTEXT_API,
      coreObjectName: 'workflow',
    };
    mockInitialEntry = '/command-menu';
    mockHasPermission.mockReturnValue(true);
    jotaiStore.set(coreWorkflowsFilterSettingsState.atom, {});
  });

  it('exposes selected workflow commands inside the command-menu route', () => {
    const { result } = renderCommands();
    expect(result.current.shouldDisplayCoreWorkflowsDeleteCommand).toBe(true);
    expect(result.current.shouldDisplayCoreWorkflowFiltersCommand).toBe(true);
  });

  it('labels the selection section with the selected workflow count', () => {
    const { result } = renderCommands();
    expect(result.current.coreSelectionSectionContext).toEqual({
      label: '1 Workflow',
    });
  });

  it('targets the open workflow on the workflow page', () => {
    mockCommandMenuContextApi = {
      ...mockCommandMenuContextApi,
      pageType: ContextStorePageType.Record,
      selectedRecords: [{ id: 'open-workflow-id' }],
    };

    const { result } = renderCommands();

    expect(result.current.shouldDisplayCoreWorkflowsDeleteCommand).toBe(true);
    expect(result.current.selectedCoreWorkflowIds).toEqual([
      'open-workflow-id',
    ]);
  });

  it('does not expose core deletion on a read-only workflow version', () => {
    mockInitialEntry = '/workflow/open-workflow-id?version=active-version-id';
    mockCommandMenuContextApi = {
      ...mockCommandMenuContextApi,
      pageType: ContextStorePageType.Record,
      selectedRecords: [{ id: 'open-workflow-id' }],
    };

    const { result } = renderCommands();

    expect(result.current.shouldDisplayCoreWorkflowsDeleteCommand).toBe(false);
  });

  it('does not expose core deletion without the workflow permission', () => {
    mockHasPermission.mockReturnValue(false);
    const { result } = renderCommands();
    expect(result.current.shouldDisplayCoreWorkflowsDeleteCommand).toBe(false);
  });
});
