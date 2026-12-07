import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';

export type RelationTargetObjectMetadataForToolSchema = Pick<
  ObjectMetadataForToolSchema,
  'nameSingular' | 'namePlural' | 'isSystem'
>;

export type RelationTargetObjectMetadataById = ReadonlyMap<
  string,
  RelationTargetObjectMetadataForToolSchema
>;
