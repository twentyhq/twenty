import { type MetadataReferenceNullability } from 'src/engine/core-modules/tool-provider/types/metadata-reference-nullability.type';

export type MetadataReferenceOptions<
  TPrefix extends string,
  TNullable extends MetadataReferenceNullability,
> = {
  prefix?: TPrefix;
  description: string;
  idDescriptionSuffix?: string;
  nullable?: TNullable;
};
