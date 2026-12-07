import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';

export type RelationTargetObjectMetadataForToolSchema = Pick<
  ObjectMetadataForToolSchema,
  'nameSingular' | 'isSystem'
> & {
  findManyToolName: string;
};

export type RelationTargetObjectMetadataById = ReadonlyMap<
  string,
  RelationTargetObjectMetadataForToolSchema
>;
