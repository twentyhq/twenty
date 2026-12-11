import { type z } from 'zod';

import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';

export type MetadataReferenceShape<
  TNameKey extends string,
  TIdKey extends string,
  TNullable extends MetadataReferenceNullability,
> = {
  [K in TNameKey]: TNullable extends 'both'
    ? z.ZodOptional<z.ZodNullable<z.ZodString>>
    : z.ZodOptional<z.ZodString>;
} & {
  [K in TIdKey]: TNullable extends 'none'
    ? z.ZodOptional<z.ZodUUID>
    : z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
};
