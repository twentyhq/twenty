import { ViewSortDirection } from 'twenty-shared/types';
import { z } from 'zod';

import { fieldReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/field-reference-schema.util';

export const createViewSortInputSchema = z.strictObject({
  viewId: z.string().uuid().describe('ID of the view to add the sort to'),
  ...fieldReferenceSchema({
    description:
      'Field to sort by (e.g. "createdAt"). get_field_metadata lists the fields of the view\'s object.',
  }),
  direction: z
    .enum(ViewSortDirection)
    .default(ViewSortDirection.ASC)
    .describe('Sort direction: ASC (ascending) or DESC (descending)'),
});
