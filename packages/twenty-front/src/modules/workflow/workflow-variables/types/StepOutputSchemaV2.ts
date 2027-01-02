import {
  type WorkflowActionType,
  type WorkflowTriggerType,
} from '@/workflow/types/Workflow';
import { type WaitForEventOutputSchema } from '@/workflow/workflow-variables/types/WaitForEventOutputSchema';
import { type OutputSchemaV2 as SharedOutputSchemaV2 } from 'twenty-shared/workflow';

export type OutputSchemaV2 = SharedOutputSchemaV2 | WaitForEventOutputSchema;

export type StepOutputSchemaV2 = {
  id: string;
  name: string;
  type: WorkflowTriggerType | WorkflowActionType;
  icon?: string;
  outputSchema: OutputSchemaV2;
  objectName?: string;
};
