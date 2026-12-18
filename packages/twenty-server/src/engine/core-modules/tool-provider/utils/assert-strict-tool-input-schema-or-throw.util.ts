import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

// zod strips unknown keys from a plain z.object, so a misnamed argument would be dropped while the tool reports success
const isStrictObjectSchema = (schema: unknown): boolean =>
  schema instanceof z.ZodObject && isDefined(schema.def.catchall);

const isStrictToolInputSchema = (inputSchema: unknown): boolean =>
  inputSchema instanceof z.ZodDiscriminatedUnion
    ? inputSchema.def.options.every(isStrictObjectSchema)
    : isStrictObjectSchema(inputSchema);

export const assertStrictToolInputSchemaOrThrow = ({
  toolName,
  inputSchema,
}: {
  toolName: string;
  inputSchema: unknown;
}): void => {
  if (!isStrictToolInputSchema(inputSchema)) {
    throw new Error(
      `Tool "${toolName}" must declare its inputSchema with z.strictObject (each variant, for a discriminated union)`,
    );
  }
};
