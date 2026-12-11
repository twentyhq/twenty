import { type MetadataReferenceKey } from 'src/engine/core-modules/tool-provider/types/metadata-reference-key.type';
import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';
import { type MetadataReferenceOptions } from 'src/engine/core-modules/tool-provider/types/metadata-reference-options.type';
import { type MetadataReferenceShape } from 'src/engine/core-modules/tool-provider/types/metadata-reference-shape.type';
import { buildMetadataReferenceShape } from 'src/engine/core-modules/tool-provider/utils/build-metadata-reference-shape.util';

export const fieldReferenceSchema = <
  const TPrefix extends string = '',
  const TNullable extends MetadataReferenceNullability = 'none',
>(
  options: MetadataReferenceOptions<TPrefix, TNullable>,
) =>
  buildMetadataReferenceShape({
    ...options,
    kind: 'Field',
  }) as MetadataReferenceShape<
    MetadataReferenceKey<TPrefix, 'FieldName'>,
    MetadataReferenceKey<TPrefix, 'FieldMetadataId'>,
    TNullable
  >;
