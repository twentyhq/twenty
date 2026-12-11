import { WorkflowDiagramCanvasBase } from '@/workflow/workflow-diagram/components/WorkflowDiagramCanvasBase';
import { EMPTY_NODE_ID } from '@/workflow/workflow-diagram/constants/EmptyNodeId';
import { WorkflowVisualizerComponentInstanceContext } from '@/workflow/workflow-diagram/states/contexts/WorkflowVisualizerComponentInstanceContext';
import { workflowDiagramComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramComponentState';
import {
  type WorkflowDiagram,
  type WorkflowDiagramStepNode,
} from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { workflowInsertStepIdsComponentState } from '@/workflow/workflow-steps/states/workflowInsertStepIdsComponentState';
import { act, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

jest.mock('@xyflow/react', () => ({
  ...jest.requireActual('@xyflow/react'),
  useReactFlow: () => ({}),
  ReactFlow: ({ nodes, edges }: WorkflowDiagram) => (
    <>
      {nodes.map(({ id, data }) => (
        <div key={id}>{'name' in data && data.name}</div>
      ))}
      {edges.map(({ id, source, target }) => (
        <div key={id}>{`${source} to ${target}`}</div>
      ))}
    </>
  ),
}));

jest.mock(
  '@/workflow/workflow-diagram/components/WorkflowDiagramRightClickCommandMenu',
  () => ({ WorkflowDiagramRightClickCommandMenu: () => null }),
);

it('replaces the insertion placeholder and its edge when the new step appears', () => {
  const instance = { instanceId: 'workflow' };
  const store = createStore();
  const diagramAtom = workflowDiagramComponentState.atomFamily(instance);
  const position = { x: 100, y: 200 };
  const step = (id: string, name: string): WorkflowDiagramStepNode => ({
    id,
    position,
    data: {
      nodeType: 'action',
      actionType: 'CODE',
      name,
      stepId: id,
      hasNextStepIds: false,
    },
  });
  const parent = step('parent', 'First step');
  store.set(diagramAtom, { nodes: [parent], edges: [] });
  store.set(workflowInsertStepIdsComponentState.atomFamily(instance), {
    stepId: 'new-step',
    parentStepId: parent.id,
    nextStepId: undefined,
    position,
  });

  render(
    <Provider store={store}>
      <WorkflowVisualizerComponentInstanceContext.Provider value={instance}>
        <WorkflowDiagramCanvasBase
          nodeTypes={{}}
          edgeTypes={{}}
          tagContainerTestId="workflow-visualizer-status"
          tagColor="yellow"
          tagText="Draft"
        />
      </WorkflowVisualizerComponentInstanceContext.Provider>
    </Provider>,
  );

  const previewEdge = `parent to ${EMPTY_NODE_ID}`;
  expect(screen.getByText('Add an Action')).toBeInTheDocument();
  expect(screen.getByText(previewEdge)).toBeInTheDocument();

  act(() => {
    store.set(diagramAtom, {
      nodes: [parent, step('new-step', 'Run code')],
      edges: [
        {
          id: 'connection',
          source: parent.id,
          sourceHandle: 'default',
          target: 'new-step',
          targetHandle: 'default',
        },
      ],
    });
  });

  expect(screen.getByText('Run code')).toBeInTheDocument();
  expect(screen.getByText('parent to new-step')).toBeInTheDocument();
  expect(screen.queryByText('Add an Action')).not.toBeInTheDocument();
  expect(screen.queryByText(previewEdge)).not.toBeInTheDocument();
});
