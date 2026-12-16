import { ViewFilterOperand } from 'twenty-shared/types';
import z from 'zod';

export const pageLayoutFilterUrlValueSchema = z.partialRecord(
  z.enum(ViewFilterOperand),
  z.string(),
);
