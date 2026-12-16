import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

import { plainDateFilterValueSchema } from '@/utils/filter/utils/validation-schemas/filterValueScalarSchemas';

// Both days are included, so a one-day range has the same start and end
export const dateRangeFilterValueSchema = z
  .string()
  .transform((value, context) => {
    try {
      return JSON.parse(value);
    } catch {
      context.addIssue({
        code: 'custom',
        message: 'Expected a stringified date range',
      });

      return z.NEVER;
    }
  })
  .pipe(
    z.strictObject({
      start: plainDateFilterValueSchema,
      end: plainDateFilterValueSchema,
    }),
  )
  .refine(
    ({ start, end }) => Temporal.PlainDate.compare(start, end) <= 0,
    'Expected the start of the range to be on or before its end',
  );
