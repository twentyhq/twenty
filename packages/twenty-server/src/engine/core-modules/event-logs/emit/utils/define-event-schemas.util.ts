import { type InputJsonSchema } from 'twenty-shared/logic-function';

export const defineEventSchemas = <
  const TSchemas extends Record<string, InputJsonSchema>,
>(
  schemas: TSchemas,
): TSchemas => schemas;
