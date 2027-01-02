import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AppPath, ContextStorePageType } from 'twenty-shared/types';

import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CoreObjectsCommands } from '@/object-core/commands/components/CoreObjectsCommands';
import { useCoreWorkflowsCommands } from '@/object-core/commands/hooks/useCoreWorkflowsCommands';
import { SelectableList } from '@/ui/layout/selectable-list/components/SelectableList';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockDeleteSelectedCoreWorkflows = jest.fn();
const mockCloseSidePanelMenu = jest.fn();
const mockNavigate = jest.fn();
let mockSelectedCoreWorkflowIds: string[] = [];
let mockIsOnCoreWorkflowShowPage = false;

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => mockNavigate,
}));

jest.mock(
  '@/object-core/workflows/hooks/useDeleteSelectedCoreWorkflows',
  () => ({
    useDeleteSelectedCoreWorkflows: () => ({
      deleteSelectedCoreWorkflows: mockDeleteSelectedCoreWorkflows,
      selectedCoreWorkflowIds: mockSelectedCoreWorkflowIds,
    }),
  }),
);

jest.mock(
  '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel',
  () => ({
    useOpenCoreObjectFiltersSidePanel: () => ({
      openCoreObjectFiltersSidePanel: jest.fn(),
    }),
  }),
);

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu: mockCloseSidePanelMenu }),
}));

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => true,
}));

const WorkflowSelectionCommands = () => (
  <CoreObjectsCommands
    commands={useCoreWorkflowsCommands().selectionCommands}
  />
);

const renderSelectionCommands = () => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

  return render(<WorkflowSelectionCommands />, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Wrapper>
        <I18nProvider i18n={i18n}>
          <MemoryRouter>
            <SelectableList
              selectableListInstanceId="core-objects-commands-test"
              selectableItemIdArray={[]}
              focusId="core-objects-commands-test"
            >
              <CommandMenuContext.Provider
                value={{
                  displayType: 'listItem',
                  containerType: CommandMenuItemContainerType.CommandMenuList,
                  isInPreviewMode: false,
                  commandMenuItems: [],
                  commandMenuContextApi: {
                    ...EMPTY_COMMAND_MENU_CONTEXT_API,
                    nativePageKey: 'workflows',
                    ...(mockIsOnCoreWorkflowShowPage
                      ? {
                          pageType: ContextStorePageType.Record,
                          selectedRecords: [{ id: 'workflow-1' }],
                        }
                      : {}),
                  },
                }}
              >
                {children}
              </CommandMenuContext.Provider>
            </SelectableList>
          </MemoryRouter>
        </I18nProvider>
      </Wrapper>
    ),
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSelectedCoreWorkflowIds = ['workflow-1'];
  mockIsOnCoreWorkflowShowPage = false;
  mockDeleteSelectedCoreWorkflows.mockResolvedValue(true);
});

it('asks for confirmation before deleting the selected workflow', async () => {
  renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflow'));

  expect(await screen.findByText('Delete workflow?')).toBeInTheDocument();
  expect(
    screen.getByText(
      'This permanently deletes this workflow and all its run history. This action cannot be undone.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Delete workflow' }),
  ).toBeInTheDocument();
  expect(mockDeleteSelectedCoreWorkflows).not.toHaveBeenCalled();
  expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
});

it('shows the selected workflow count when several workflows are selected', async () => {
  mockSelectedCoreWorkflowIds = ['workflow-1', 'workflow-2', 'workflow-3'];

  renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflows'));

  expect(await screen.findByText('Delete 3 workflows?')).toBeInTheDocument();
  expect(
    screen.getByText(
      'This permanently deletes these 3 workflows and all their run history. This action cannot be undone.',
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Delete workflows' }),
  ).toBeInTheDocument();
});

it('deletes nothing and keeps the side panel open when cancelled', async () => {
  renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflow'));
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

  await waitFor(() =>
    expect(screen.queryByText('Delete workflow?')).not.toBeInTheDocument(),
  );
  expect(mockDeleteSelectedCoreWorkflows).not.toHaveBeenCalled();
  expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
});

it('closes the side panel and deletes the selection once confirmed', async () => {
  mockSelectedCoreWorkflowIds = ['workflow-1', 'workflow-2'];

  renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflows'));
  await userEvent.click(
    await screen.findByRole('button', { name: 'Delete workflows' }),
  );

  expect(mockCloseSidePanelMenu).toHaveBeenCalledTimes(1);
  expect(mockDeleteSelectedCoreWorkflows).toHaveBeenCalledTimes(1);
  expect(mockDeleteSelectedCoreWorkflows).toHaveBeenCalledWith([
    'workflow-1',
    'workflow-2',
  ]);
  expect(mockNavigate).not.toHaveBeenCalled();
});

it('goes back to the workflows list after deleting from the workflow page', async () => {
  mockIsOnCoreWorkflowShowPage = true;
  mockSelectedCoreWorkflowIds = [];

  renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflow'));
  await userEvent.click(
    await screen.findByRole('button', { name: 'Delete workflow' }),
  );

  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith(AppPath.WorkflowIndexPage),
  );
  expect(mockDeleteSelectedCoreWorkflows).toHaveBeenCalledWith(['workflow-1']);
});

it('does not reopen the confirmation when the side panel closes while it is open', async () => {
  const { rerender } = renderSelectionCommands();

  await userEvent.click(screen.getByText('Delete Workflow'));
  expect(await screen.findByText('Delete workflow?')).toBeInTheDocument();

  rerender(<></>);
  rerender(<WorkflowSelectionCommands />);

  expect(await screen.findByText('Delete Workflow')).toBeInTheDocument();
  expect(screen.queryByText('Delete workflow?')).not.toBeInTheDocument();
});
