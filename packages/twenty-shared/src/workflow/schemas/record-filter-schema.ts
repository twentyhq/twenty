import { z } from 'zod';
import { ViewFilterOperand } from '../../types/ViewFilterOperand';

export const recordFilterSchema = z.strictObject({
  id: z.string().optional(),
  fieldMetadataId: z.string(),
  operand: z.enum(ViewFilterOperand),
  value: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Always a string, in the format the operand and the field type expect. IS_RELATIVE on a date field: PAST, NEXT or THIS, then an amount, then DAY, WEEK, MONTH, QUARTER or YEAR, such as "NEXT_30_DAY". IS_BETWEEN on a date field: a stringified range with both days included, such as {"start":"2026-01-01","end":"2026-03-31"}. Select and multi-select fields: a stringified array of option values, such as ["CUSTOMER"]. Leave it out for IS_EMPTY, IS_NOT_EMPTY, IS_IN_PAST, IS_IN_FUTURE and IS_TODAY.',
    ),
  recordFilterGroupId: z.string().nullable().optional(),
  positionInRecordFilterGroup: z.number().nullable().optional(),
  subFieldName: z.string().nullable().optional(),
  relationTargetFieldMetadataId: z.string().nullable().optional(),
});
