import { ViewSortDirection } from 'twenty-shared/types';
import { z } from 'zod';

export const createViewSortInputSchema = z.object({
  viewId: z.string().uuid().describe('ID of the view to add the sort to'),
  fieldName: z
    .string()
    .optional()
    .describe(
      'Field to sort by (e.g. "createdAt"). get_field_metadata lists the fields of the view\'s object.',
    ),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe('ID of the field to sort by, instead of fieldName.'),
  direction: z
    .enum(ViewSortDirection)
    .default(ViewSortDirection.ASC)
    .describe('Sort direction: ASC (ascending) or DESC (descending)'),
});
