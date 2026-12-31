import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { getWorkflowVisualizerComponentInstanceId } from '@/workflow/utils/getWorkflowVisualizerComponentInstanceId';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { showWorkflowRunStepInPane } from '@/workflow/workflow-diagram/utils/showWorkflowRunStepInPane';
import { WorkflowRunTabId } from '@/workflow/workflow-steps/types/WorkflowRunTabId';
import { getWorkflowRunStepTabListComponentInstanceId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepTabListComponentInstanceId';
import { createStore } from 'jotai';
import { StepStatus } from 'twenty-shared/workflow';

describe('showWorkflowRunStepInPane', () => {
  it('should select the step of the run and reset its tab list to the default tab', () => {
    const store = createStore();
    const workflowRunId = 'workflow-run-id';
    const tabListActiveTabId = activeTabIdComponentState.atomFamily({
      instanceId: getWorkflowRunStepTabListComponentInstanceId({
        workflowRunId,
      }),
    });

    store.set(tabListActiveTabId, WorkflowRunTabId.INPUT);

    showWorkflowRunStepInPane({
      workflowRunId,
      stepId: 'step-id',
      stepExecutionStatus: StepStatus.SUCCESS,
      store,
    });

    expect(
      store.get(
        workflowSelectedNodeComponentState.atomFamily({
          instanceId: getWorkflowVisualizerComponentInstanceId({
            recordId: workflowRunId,
          }),
        }),
      ),
    ).toBe('step-id');
    expect(store.get(tabListActiveTabId)).toBe(WorkflowRunTabId.OUTPUT);
  });
});
