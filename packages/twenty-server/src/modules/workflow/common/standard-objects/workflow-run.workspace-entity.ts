import { registerEnumType } from '@nestjs/graphql';

import { type ActorMetadata } from 'twenty-shared/types';
import {
  type WorkflowRunStepInfos,
  type WorkflowRunStepLogs,
} from 'twenty-shared/workflow';

import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type TimelineActivityWorkspaceEntity } from 'src/modules/timeline/standard-objects/timeline-activity.workspace-entity';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export enum WorkflowRunStatus {
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  ENQUEUED = 'ENQUEUED',
  STOPPING = 'STOPPING',
  STOPPED = 'STOPPED',
}

registerEnumType(WorkflowRunStatus, {
  name: 'WorkflowRunStatusEnum',
  description: 'Status of the workflow run',
});

export type StepOutput = {
  id: string;
  output: WorkflowActionOutput;
};

export type WorkflowRunOutput = {
  flow: {
    trigger: WorkflowTrigger;
    steps: WorkflowAction[];
  };
  stepsOutput?: Record<string, WorkflowActionOutput>;
  error?: string;
};

export type WorkflowRunState = {
  flow: {
    trigger: WorkflowTrigger;
    steps: WorkflowAction[];
  };
  stepInfos: WorkflowRunStepInfos;
  // Empty on runs that could not start for lack of one, and on finished runs older than identities
  identity?: RunIdentity | null;
  workflowRunError?: string;
};

export class WorkflowRunWorkspaceEntity extends BaseWorkspaceEntity {
  name: string | null;
  enqueuedAt: Date | null;
  startedAt: string | null;
  endedAt: string | null;
  status: WorkflowRunStatus;
  createdBy: ActorMetadata;
  updatedBy: ActorMetadata;
  state: WorkflowRunState;
  stepLogs: WorkflowRunStepLogs | null;
  position: number;
  searchVector: string;
  coreWorkflowId: string | null;
  coreWorkflowVersionId: string | null;
  timelineActivities: EntityRelation<TimelineActivityWorkspaceEntity[]>;
}
