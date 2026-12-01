import { z } from 'zod';

import {
  viewFilterOperandInputSchema,
  viewFilterValueInputSchema,
} from 'src/engine/metadata-modules/view-filter/tools/schemas/view-filter-operand-and-value-input.schema';

export const createViewFilterInputSchema = z.object({
  viewId: z.string().uuid().describe('ID of the view to add the filter to'),
  fieldMetadataId: z
    .string()
    .uuid()
    .describe(
      'ID of the field to filter on. Use get_field_metadata to find field IDs.',
    ),
  operand: viewFilterOperandInputSchema,
  value: viewFilterValueInputSchema,
  subFieldName: z
    .string()
    .optional()
    .describe(
      'Required for composite fields — e.g. "amountMicros" for CURRENCY, "addressCity" for ADDRESS, "firstName" or "lastName" for FULL_NAME.',
    ),
});
