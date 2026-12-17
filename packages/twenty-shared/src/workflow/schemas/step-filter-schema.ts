import { ViewFilterOperandDeprecated } from '@/types';
import { z } from 'zod';
import { ViewFilterOperand } from '../../types/ViewFilterOperand';

export const stepFilterSchema = z.strictObject({
  id: z.string(),
  type: z
    .string()
    .describe(
      'Type of the tested value, which decides how it is compared: the field type for a record field (TEXT, NUMBER, BOOLEAN, DATE_TIME, SELECT, MULTI_SELECT, CURRENCY, RELATION, ACTOR, ...), otherwise the output schema type (number, boolean, array). Any other type, such as "unknown" or "string", compares loosely.',
    ),
  stepOutputKey: z
    .string()
    .describe(
      'The value being tested: a single variable reference and nothing else, such as "{{<step-id>.fieldName}}", or "{{trigger.properties.after.fieldName}}" in a database event trigger filter. Any other text, a bare field name included, is compared as that literal text.',
    ),
  operand: z.enum(ViewFilterOperand).or(z.enum(ViewFilterOperandDeprecated)),
  value: z
    .string()
    .describe(
      'The value to compare with, always a string, which may contain variables. SELECT and MULTI_SELECT: a stringified array of option values, such as ["CUSTOMER"]. BOOLEAN: "true" or "false". Empty for IS_EMPTY and IS_NOT_EMPTY. A variable that resolves to null turns IS and CONTAINS into IS_EMPTY, IS_NOT and DOES_NOT_CONTAIN into IS_NOT_EMPTY.',
    ),
  stepFilterGroupId: z
    .string()
    .describe('Id of the group in stepFilterGroups this condition belongs to.'),
  positionInStepFilterGroup: z.number().optional(),
  fieldMetadataId: z.string().optional(),
  compositeFieldSubFieldName: z
    .string()
    .optional()
    .describe(
      'For a composite field type, the sub-field that stepOutputKey points to, such as "currencyCode" for "{{<step-id>.amount.currencyCode}}" or "source" for "{{trigger.properties.after.createdBy.source}}". It decides how that sub-field is compared.',
    ),
  isFullRecord: z.boolean().optional(),
});
