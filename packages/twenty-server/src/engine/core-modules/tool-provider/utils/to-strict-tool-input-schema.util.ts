import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';

// zod strips unknown keys by default, so a misnamed argument would be dropped while the tool reports success
const toStrictObject = (schema: z.ZodObject): z.ZodObject =>
  isDefined(schema.def.catchall) ? schema : schema.strict();

export const toStrictToolInputSchema = (
  inputSchema: ToolInputSchema,
): ToolInputSchema => {
  if (inputSchema instanceof z.ZodObject) {
    return toStrictObject(inputSchema);
  }

  const strictUnion = z.discriminatedUnion(
    inputSchema.def.discriminator,
    inputSchema.def.options.map(toStrictObject) as [
      z.ZodObject,
      ...z.ZodObject[],
    ],
  );

  return isDefined(inputSchema.description)
    ? strictUnion.describe(inputSchema.description)
    : strictUnion;
};
