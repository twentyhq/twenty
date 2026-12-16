import { ViewFilterOperand } from 'twenty-shared/types';
import z from 'zod';

export const pageFilterUrlValueSchema = z.partialRecord(
  z.enum(ViewFilterOperand),
  z.string(),
);
