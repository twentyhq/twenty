import { type MetadataReferenceKey } from 'src/engine/core-modules/tool-provider/types/metadata-reference-key.type';
import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';
import { type MetadataReferenceOptions } from 'src/engine/core-modules/tool-provider/types/metadata-reference-options.type';
import { type MetadataReferenceShape } from 'src/engine/core-modules/tool-provider/types/metadata-reference-shape.type';
import { buildMetadataReferenceShape } from 'src/engine/core-modules/tool-provider/utils/build-metadata-reference-shape.util';

// prefix "target" gives targetObjectName / targetObjectMetadataId
export const objectReferenceSchema = <
  const TPrefix extends string = '',
  const TNullable extends MetadataReferenceNullability = 'none',
>({
  example,
  description,
  ...options
}: MetadataReferenceOptions<TPrefix, TNullable> & { example: string }) =>
  buildMetadataReferenceShape({
    ...options,
    kind: 'Object',
    description: `${description}, singular or plural (e.g. "${example}")`,
  }) as MetadataReferenceShape<
    MetadataReferenceKey<TPrefix, 'ObjectName'>,
    MetadataReferenceKey<TPrefix, 'ObjectMetadataId'>,
    TNullable
  >;
