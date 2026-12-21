import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowSettingRuleArgs = {
  step: Pick<WorkflowAction, 'id' | 'name'>;
  path: string;
  value: unknown;
  flatObjectMetadata: FlatObjectMetadata | undefined;
} & WorkflowValidationContext;

export type WorkflowSettingRule = (
  args: WorkflowSettingRuleArgs,
) => WorkflowValidationIssue[];
