import { type MessageDescriptor } from '@lingui/core';
import { type ToolApproval, type ToolWidgetName } from 'twenty-shared/ai';

import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';
import { type RelationTargetObjectMetadataById } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';

type DatabaseCrudObjectAccess = {
  canCreateRecords: boolean;
  canReadRecords: boolean;
  canUpdateRecords: boolean;
  canSoftDeleteRecords: boolean;
  canDestroyRecords: boolean;
  canBeManagedByAutomation: boolean;
  isSystem: boolean;
};

type DatabaseCrudToolSchemaInput = {
  objectMetadata: Pick<ObjectMetadataForToolSchema, 'fields'>;
  unreadableFieldMetadataIds: ReadonlySet<string>;
  nonUpdatableFieldMetadataIds: ReadonlySet<string>;
  relationTargetObjectMetadataById?: RelationTargetObjectMetadataById;
};

export type DatabaseCrudToolSpec = {
  verb: MessageDescriptor;
  isPlural: boolean;
  isReadOnly?: true;
  isDestructive?: true;
  approval?: ToolApproval;
  // group_by answers with aggregates, not the recordReferences the records widget links
  widgetName?: ToolWidgetName;
  // Read tools only: a relation filter makes a bulk update or delete easy to aim too wide
  usesRelationTargets?: true;
  isAvailable: (access: DatabaseCrudObjectAccess) => boolean;
  buildDescription: (names: {
    labelSingular: string;
    labelPlural: string;
    snakePlural: string;
  }) => string;
  // null when the object offers nothing to build the tool on, so it is left out
  buildInputSchema: (input: DatabaseCrudToolSchemaInput) => object | null;
};
