import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { ActivateWorkflowSingleRecordCommand } from '@/command-menu-item/engine-command/record/single-record/workflow/components/ActivateWorkflowSingleRecordCommand';

const mockActivateWorkflowVersion = jest.fn();
const mockSavePendingWorkflowFlow = jest.fn();
let mockVersionIdOnScreen = 'draft';

jest.mock(
  '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect',
  () => ({
    HeadlessEngineCommandWrapperEffect: ({
      execute,
    }: {
      execute: () => Promise<unknown>;
    }) => <button onClick={() => execute()}>Execute</button>,
  }),
);
jest.mock(
  '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi',
  () => ({
    useHeadlessCommandContextApi: () => ({
      selectedRecords: [{ id: 'workflow' }],
      commandMenuSelectedRecords: [
        { id: 'workflow', currentVersion: { id: mockVersionIdOnScreen } },
      ],
    }),
  }),
);
jest.mock('@/workflow/hooks/useActivateWorkflowVersion', () => ({
  useActivateWorkflowVersion: () => ({
    activateWorkflowVersion: mockActivateWorkflowVersion,
  }),
}));
jest.mock('@/workflow/hooks/useSavePendingWorkflowFlow', () => ({
  useSavePendingWorkflowFlow: () => ({
    savePendingWorkflowFlow: mockSavePendingWorkflowFlow,
  }),
}));
jest.mock('@/workflow/hooks/useWorkflowWithCurrentVersion', () => ({
  useWorkflowWithCurrentVersion: () => ({
    id: 'workflow',
    currentVersion: { id: 'draft' },
  }),
}));

const clickActivate = async (versionIdOnScreen: string) => {
  mockVersionIdOnScreen = versionIdOnScreen;

  render(
    <MemoryRouter initialEntries={['/workflows']}>
      <ActivateWorkflowSingleRecordCommand />
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Execute' }));
};

describe('ActivateWorkflowSingleRecordCommand', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSavePendingWorkflowFlow.mockResolvedValue({
      isSaved: true,
      savedDraftFlow: undefined,
    });
  });

  it('activates the version the menu showed, whatever the page URL', async () => {
    await clickActivate('deactivated-version');

    expect(mockSavePendingWorkflowFlow).not.toHaveBeenCalled();
    expect(mockActivateWorkflowVersion).toHaveBeenCalledWith({
      workflowVersionId: 'deactivated-version',
    });
  });

  it('saves and activates the editable version when it is the one shown', async () => {
    await clickActivate('draft');

    expect(mockSavePendingWorkflowFlow).toHaveBeenCalled();
    expect(mockActivateWorkflowVersion).toHaveBeenCalledWith({
      workflowVersionId: 'draft',
    });
  });
});
