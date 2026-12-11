import { z } from 'zod';

import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';
import { type MetadataReferenceOptions } from 'src/engine/core-modules/tool-provider/types/metadata-reference-options.type';

export const buildMetadataReferenceShape = ({
  kind,
  prefix = '',
  description,
  idDescriptionSuffix,
  nullable = 'none',
}: MetadataReferenceOptions<string, MetadataReferenceNullability> & {
  kind: 'Object' | 'Field';
}) => {
  const toKey = (suffix: string) =>
    prefix === ''
      ? `${suffix.charAt(0).toLowerCase()}${suffix.slice(1)}`
      : `${prefix}${suffix}`;
  const nameKey = toKey(`${kind}Name`);
  const nameSchema = z.string();
  const idSchema = z.uuid();

  return {
    [nameKey]: (nullable === 'both' ? nameSchema.nullable() : nameSchema)
      .optional()
      .describe(description),
    [toKey(`${kind}MetadataId`)]: (nullable === 'none'
      ? idSchema
      : idSchema.nullable()
    )
      .optional()
      .describe(
        [`Id of the ${kind.toLowerCase()}, instead of ${nameKey}`]
          .concat(idDescriptionSuffix ?? [])
          .join('. '),
      ),
  };
};
