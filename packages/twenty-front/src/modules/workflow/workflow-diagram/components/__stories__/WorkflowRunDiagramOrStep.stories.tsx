import { OpenInFullPageShortcutEffect } from '@/pane-page/components/OpenInFullPageShortcutEffect';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { flowComponentState } from '@/workflow/states/flowComponentState';
import { type WorkflowFormAction } from '@/workflow/types/Workflow';
import { WorkflowRunDiagramOrStep } from '@/workflow/workflow-diagram/components/WorkflowRunDiagramOrStep';
import { workflowDiagramComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramComponentState';
import { type WorkflowRunDiagram } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { StepStatus } from 'twenty-shared/workflow';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedWorkflowNodeId } from '~/testing/mock-data/workflow';
import { oneSucceededWorkflowRunQueryResult } from '~/testing/mock-data/workflow-run';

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

const FORM_STEP: WorkflowFormAction = {
  id: mockedWorkflowNodeId,
  type: 'FORM',
  name: 'Form',
  valid: true,
  settings: {
    input: [
      {
        id: 'discount-field',
        name: 'discount',
        label: 'Discount',
        type: FieldMetadataType.NUMBER,
        placeholder: 'Enter discount',
        settings: {},
      },
    ],
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
};

const FORM_STEP_RUN_DIAGRAM: WorkflowRunDiagram = {
  nodes: [
    {
      id: FORM_STEP.id,
      position: { x: 0, y: 0 },
      data: {
        nodeType: 'action',
        actionType: 'FORM',
        name: FORM_STEP.name,
        runStatus: StepStatus.PENDING,
        hasNextStepIds: false,
        stepId: FORM_STEP.id,
      },
    },
  ],
  edges: [],
};

const WORKFLOW_RUN_WAITING_ON_FORM_STEP = {
  workflowRun: {
    ...oneSucceededWorkflowRunQueryResult.workflowRun,
    status: 'RUNNING',
    endedAt: null,
    state: {
      ...oneSucceededWorkflowRunQueryResult.workflowRun.state,
      flow: {
        ...oneSucceededWorkflowRunQueryResult.workflowRun.state.flow,
        steps: [FORM_STEP],
      },
      stepInfos: {
        trigger: { status: 'SUCCESS', result: {} },
        [FORM_STEP.id]: { status: 'PENDING' },
      },
    },
  },
};

const FORM_STEP_HANDLERS = [
  graphql.query('FindOneWorkflowRun', () =>
    HttpResponse.json({ data: WORKFLOW_RUN_WAITING_ON_FORM_STEP }),
  ),
  graphql.mutation('UpdateWorkflowRunStep', () =>
    HttpResponse.json({ data: { updateWorkflowRunStep: { step: FORM_STEP } } }),
  ),
  graphql.mutation('SubmitFormStep', () =>
    HttpResponse.json({ data: { submitFormStep: true } }),
  ),
  ...graphqlMocks.handlers,
];

const openInFullPage = fn();

const SECOND_PANE_CONTEXT: PaneContextValue = {
  panePosition: 'second',
  isFocused: () => true,
  getLocation: () => null,
  openInSecondPane: () => {},
  openInSamePane: () => {},
  openOutsideSplitView: () => {},
  openInFullPage,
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
        <OpenInFullPageShortcutEffect />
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
  beforeEach: () => {
    openInFullPage.mockClear();
  },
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

const showFormStepWaitingForAnswer = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);

  await canvas.findByRole('button', { name: 'Back' });

  jotaiStore.set(
    workflowDiagramComponentState.atomFamily({
      instanceId: WORKFLOW_VISUALIZER_COMPONENT_INSTANCE_ID,
    }),
    FORM_STEP_RUN_DIAGRAM,
  );
  jotaiStore.set(
    flowComponentState.atomFamily({
      instanceId: WORKFLOW_VISUALIZER_COMPONENT_INSTANCE_ID,
    }),
    (flow) => (isDefined(flow) ? { ...flow, steps: [FORM_STEP] } : flow),
  );

  await canvas.findByRole('button', { name: /Submit/ });

  return canvas;
};

const expectFormStepSubmittedWithoutOpeningFullPage = async (
  canvas: ReturnType<typeof within>,
) => {
  await waitFor(() => {
    expect(
      canvas.queryByRole('button', { name: 'Back' }),
    ).not.toBeInTheDocument();
  });
  expect(openInFullPage).not.toHaveBeenCalled();
};

export const CmdEnterOutsideFieldSubmitsFormStep: Story = {
  args: { workflowRunStatus: 'RUNNING' },
  parameters: { msw: { handlers: FORM_STEP_HANDLERS } },
  play: async ({ canvasElement }) => {
    const canvas = await showFormStepWaitingForAnswer(canvasElement);

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

    await expectFormStepSubmittedWithoutOpeningFullPage(canvas);

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

    expect(openInFullPage).toHaveBeenCalledTimes(1);
  },
};

export const CmdEnterInsideFieldSubmitsFormStep: Story = {
  args: { workflowRunStatus: 'RUNNING' },
  parameters: { msw: { handlers: FORM_STEP_HANDLERS } },
  play: async ({ canvasElement }) => {
    const canvas = await showFormStepWaitingForAnswer(canvasElement);

    await userEvent.type(
      await canvas.findByPlaceholderText('Enter discount'),
      '10',
    );
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

    await expectFormStepSubmittedWithoutOpeningFullPage(canvas);
  },
};
