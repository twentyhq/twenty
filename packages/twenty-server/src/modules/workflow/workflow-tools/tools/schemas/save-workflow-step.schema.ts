import { workflowActionSchema } from 'twenty-shared/workflow';
import { z } from 'zod';

// Unknown keys are rejected so a step that nests others is not saved without them
const [firstStepSchema, ...otherStepSchemas] = workflowActionSchema.options.map(
  (stepSchema) => stepSchema.strict(),
);

export const saveWorkflowStepSchema = z.discriminatedUnion('type', [
  firstStepSchema,
  ...otherStepSchemas,
]);
