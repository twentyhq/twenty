import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';

export type WorkflowDataModel = Omit<WorkflowValidationContext, 'application'>;
