import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { WorkflowRunDiagramOrStep } from '@/workflow/workflow-diagram/components/WorkflowRunDiagramOrStep';
import { workflowDiagramComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramComponentState';
import { type WorkflowRunDiagram } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { StepStatus } from 'twenty-shared/workflow';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedWorkflowNodeId } from '~/testing/mock-data/workflow';

const WORKFLOW_VISUALIZER_COMPONENT_INSTANCE_ID = 'workflow-visualizer-test-id';

const WORKFLOW_RUN_DIAGRAM: WorkflowRunDiagram = {
  nodes: [
    {
      id: mockedWorkflowNodeId,
      position: { x: 0, y: 0 },
      data: {
        nodeType: 'action',
        actionType: 'CREATE_RECORD',
        name: 'Create Record',
        runStatus: StepStatus.SUCCESS,
        hasNextStepIds: false,
        stepId: mockedWorkflowNodeId,
      },
    },
  ],
  edges: [],
};

const SECOND_PANE_CONTEXT: PaneContextValue = {
  panePosition: 'second',
  isFocused: () => true,
  getLocation: () => null,
  openInSecondPane: () => {},
  openInSamePane: () => {},
  openOutsideSplitView: () => {},
  openInFullPage: () => {},
  closeSecondPane: () => {},
};

const StyledPane = styled.div`
  height: 600px;
  width: 600px;
`;

const meta: Meta<typeof WorkflowRunDiagramOrStep> = {
  title: 'Modules/Workflow/WorkflowRunDiagramOrStep',
  component: WorkflowRunDiagramOrStep,
  parameters: {
    msw: graphqlMocks,
  },
  args: {
    workflowRunId: '123',
    workflowRunStatus: 'COMPLETED',
  },
  decorators: [
    (Story) => (
      <PaneContext.Provider value={SECOND_PANE_CONTEXT}>
        <StyledPane>
          <Story />
        </StyledPane>
      </PaneContext.Provider>
    ),
    WorkflowStepDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
    WorkspaceDecorator,
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const BackShowsDiagramAndNodeClickShowsStep: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    jotaiStore.set(
      workflowDiagramComponentState.atomFamily({
        instanceId: WORKFLOW_VISUALIZER_COMPONENT_INSTANCE_ID,
      }),
      WORKFLOW_RUN_DIAGRAM,
    );

    await userEvent.click(await canvas.findByRole('button', { name: 'Back' }));

    await waitFor(() => {
      expect(
        canvas.queryByRole('button', { name: 'Back' }),
      ).not.toBeInTheDocument();
    });

    await userEvent.click(await canvas.findByText('Create Record'));

    expect(
      await canvas.findByRole('button', { name: 'Back' }),
    ).toBeInTheDocument();
  },
};
