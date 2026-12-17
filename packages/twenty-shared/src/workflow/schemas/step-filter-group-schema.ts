import { z } from 'zod';
import { StepLogicalOperator } from '../../types/StepFilters';

export const stepFilterGroupSchema = z.strictObject({
  id: z.string(),
  logicalOperator: z
    .enum(StepLogicalOperator)
    .describe("How the group's conditions and nested groups combine."),
  parentStepFilterGroupId: z
    .string()
    .optional()
    .describe(
      'Id of the group this group is nested in. Leave it out on a root group. A FILTER step or a trigger filter needs every root group to match; an IF_ELSE branch tests only its own root group.',
    ),
  positionInStepFilterGroup: z.number().optional(),
});
