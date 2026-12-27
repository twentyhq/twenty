import { StepLogicalOperator, ViewFilterOperand } from 'twenty-shared/types';

import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { computeAutomatedTriggerFromWorkflowVersion } from 'src/engine/core-modules/workflow/utils/compute-automated-trigger-from-workflow-version.util';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const buildWorkflowVersion = (trigger: WorkflowTrigger | null) => ({
  id: 'core-version-1',
  workflowId: 'workspace-workflow-1',
  coreWorkflowId: 'core-workflow-1',
  applicationId: 'application-1',
  triggers: trigger ? [trigger] : [],
});

describe('computeAutomatedTriggerFromWorkflowVersion', () => {
  it('should build a database event trigger from the core version', () => {
    const workflowVersion = buildWorkflowVersion({
      type: WorkflowTriggerType.DATABASE_EVENT,
      name: 'Record created',
      settings: { eventName: 'company.created', outputSchema: {} },
    });

    expect(
      computeAutomatedTriggerFromWorkflowVersion({ workflowVersion }),
    ).toEqual({
      workflowId: 'core-workflow-1',
      applicationId: 'application-1',
      coreWorkflowVersionId: 'core-version-1',
      type: AutomatedTriggerType.DATABASE_EVENT,
      settings: { eventName: 'company.created', outputSchema: {} },
    });
  });

  it('should register an app event trigger by its event', () => {
    const workflowVersion = buildWorkflowVersion({
      type: WorkflowTriggerType.APP_EVENT,
      name: 'Message added',
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        outputSchema: {},
      },
    });

    expect(
      computeAutomatedTriggerFromWorkflowVersion({ workflowVersion }),
    ).toEqual({
      workflowId: 'core-workflow-1',
      applicationId: 'application-1',
      coreWorkflowVersionId: 'core-version-1',
      type: AutomatedTriggerType.APP_EVENT,
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      },
    });
  });

  it('should keep the filter of an app event trigger', () => {
    const filter = {
      stepFilterGroups: [
        { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
      ],
      stepFilters: [
        {
          id: 'filter-id',
          type: 'string',
          stepOutputKey: '{{trigger.properties.channelId}}',
          operand: ViewFilterOperand.IS,
          value: 'channel-1',
          stepFilterGroupId: 'filter-group-id',
        },
      ],
    };
    const workflowVersion = buildWorkflowVersion({
      type: WorkflowTriggerType.APP_EVENT,
      name: 'Message added',
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        filter,
        outputSchema: {},
      },
    });

    expect(
      computeAutomatedTriggerFromWorkflowVersion({ workflowVersion })?.settings,
    ).toEqual({
      eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      filter,
    });
  });

  it('should keep the account an app event trigger listens to', () => {
    const workflowVersion = buildWorkflowVersion({
      type: WorkflowTriggerType.APP_EVENT,
      name: 'Message received',
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        connectedAccountId: '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
        outputSchema: {},
      },
    });

    expect(
      computeAutomatedTriggerFromWorkflowVersion({ workflowVersion })?.settings,
    ).toEqual({
      eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      connectedAccountId: '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    });
  });

  it('should return null for manual triggers', () => {
    const workflowVersion = buildWorkflowVersion({
      type: WorkflowTriggerType.MANUAL,
      name: 'Manual trigger',
      settings: { outputSchema: {} },
    });

    expect(
      computeAutomatedTriggerFromWorkflowVersion({ workflowVersion }),
    ).toBeNull();
  });
});
