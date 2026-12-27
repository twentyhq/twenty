import { type WorkflowAiAgentAction } from '@/workflow/types/Workflow';
import { WorkflowEditActionAiAgent } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/components/WorkflowEditActionAiAgent';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useQuery: () => ({ data: undefined, loading: false }),
}));
jest.mock('@/workflow/workflow-steps/components/WorkflowStepFooter', () => ({
  WorkflowStepFooter: () => null,
}));
jest.mock(
  '@/workflow/workflow-steps/workflow-actions/ai-agent-action/components/WorkflowAiAgentGenerateStepPromptTab',
  () => ({ WorkflowAiAgentGenerateStepPromptTab: () => null }),
);
jest.mock('@/mcp-servers/hooks/useFindManyMcpServers', () => ({
  useFindManyMcpServers: () => ({ mcpServers: [] }),
}));
jest.mock(
  '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags',
  () => ({ useSettingsPermissionFlags: () => [] }),
);

const deletedAgentStep: WorkflowAiAgentAction = {
  id: 'ai-step-id',
  name: 'Agent',
  type: 'AI_AGENT',
  valid: true,
  settings: {
    input: { agentId: 'deleted-agent-id', prompt: 'Qualify the lead' },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
};

const generateStep: WorkflowAiAgentAction = {
  ...deletedAgentStep,
  settings: {
    ...deletedAgentStep.settings,
    input: {
      instructions: '',
      prompt: 'Qualify the lead',
      scope: { permissionFlagUniversalIdentifiers: ['send-email-tool'] },
    },
  },
};

const renderStep = ({
  action,
  onActionUpdate = jest.fn(),
}: {
  action: WorkflowAiAgentAction;
  onActionUpdate?: (action: WorkflowAiAgentAction) => void;
}) =>
  render(
    <WorkflowEditActionAiAgent
      action={action}
      actionOptions={{ onActionUpdate }}
    />,
    {
      wrapper: ({ children }) => (
        <MemoryRouter>
          <I18nProvider i18n={i18n}>
            <JotaiProvider store={createStore()}>{children}</JotaiProvider>
          </I18nProvider>
        </MemoryRouter>
      ),
    },
  );

describe('WorkflowEditActionAiAgent', () => {
  beforeAll(() => {
    // jsdom has no PointerEvent, which the switch dispatches on click
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  it('tells the author when the agent the step runs is missing', async () => {
    renderStep({ action: deletedAgentStep });

    expect(
      await screen.findByText(
        'The agent this step runs could not be loaded. It may have been deleted.',
      ),
    ).toBeVisible();
  });

  it('saves a permission granted on a step without an agent in its scope', async () => {
    const onActionUpdate = jest.fn();

    renderStep({ action: generateStep, onActionUpdate });

    await userEvent.click(screen.getByRole('tab', { name: 'Permissions' }));
    await userEvent.click(screen.getByRole('switch', { name: 'See' }));

    await waitFor(() =>
      expect(onActionUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            input: expect.objectContaining({
              scope: {
                permissionFlagUniversalIdentifiers: ['send-email-tool'],
                recordsPermissions: {
                  canReadAllRecords: true,
                  canUpdateAllRecords: false,
                  canSoftDeleteAllRecords: false,
                  canDestroyAllRecords: false,
                },
              },
            }),
          }),
        }),
      ),
    );
  });
});
