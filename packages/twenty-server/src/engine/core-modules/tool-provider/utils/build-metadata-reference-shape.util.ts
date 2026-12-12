import { isNonEmptyString } from '@sniptt/guards';
import { z } from 'zod';

import { type MetadataReferenceKey } from 'src/engine/core-modules/tool-provider/types/metadata-reference-key.type';
import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';
import { type MetadataReferenceOptions } from 'src/engine/core-modules/tool-provider/types/metadata-reference-options.type';
import { type MetadataReferenceShape } from 'src/engine/core-modules/tool-provider/types/metadata-reference-shape.type';

export const buildMetadataReferenceShape = <
  const TKind extends 'Object' | 'Field',
  const TPrefix extends string,
  const TNullable extends MetadataReferenceNullability,
>({
  kind,
  prefix,
  description,
  idDescriptionSuffix,
  nullable,
}: MetadataReferenceOptions<TPrefix, TNullable> & { kind: TKind }) => {
  const toKey = (suffix: string) =>
    isNonEmptyString(prefix)
      ? `${prefix}${suffix}`
      : `${suffix.charAt(0).toLowerCase()}${suffix.slice(1)}`;
  const nameKey = toKey(`${kind}Name`);
  const nameSchema = z.string();
  const idSchema = z.uuid();
  const nullability = nullable ?? 'none';

  // keys are built at runtime, so TypeScript cannot infer them from the prefix
  return {
    [nameKey]: (nullability === 'both' ? nameSchema.nullable() : nameSchema)
      .optional()
      .describe(description),
    [toKey(`${kind}MetadataId`)]: (nullability === 'none'
      ? idSchema
      : idSchema.nullable()
    )
      .optional()
      .describe(
        [`Id of the ${kind.toLowerCase()}, instead of ${nameKey}`]
          .concat(idDescriptionSuffix ?? [])
          .join('. '),
      ),
  } as MetadataReferenceShape<
    MetadataReferenceKey<TPrefix, `${TKind}Name`>,
    MetadataReferenceKey<TPrefix, `${TKind}MetadataId`>,
    TNullable
  >;
};
