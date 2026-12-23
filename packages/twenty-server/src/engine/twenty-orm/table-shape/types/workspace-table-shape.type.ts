import { type FieldMetadataType } from 'twenty-shared/types';

import { type RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

export type WorkspaceColumnShape = {
  columnName: string;
  fieldMetadataId: string;
  fieldName: string;
  fieldMetadataType: FieldMetadataType;
  compositeParentFieldName?: string;
};

export type WorkspaceRelationShape = {
  fieldName: string;
  fieldMetadataId: string;
  relationType: RelationType;
  targetObjectMetadataId: string;
  targetFieldMetadataId: string | null;
  joinColumnName?: string;
};

export type WorkspaceComputedLookupShape = {
  alias: string;
  targetObjectMetadataId: string;
  recordIdExpression: string;
};

export type WorkspaceComputedColumnShape = {
  columnName: string;
  sqlType: string;
  // Undefined when the value cannot be computed, so the column reads as NULL
  expression?: string;
  dependencies: { alias: string; fieldMetadataId: string }[];
};

// Stored formulas one statement can compute together: a pass reads the columns the passes before it wrote
export type WorkspaceStoredComputedColumnPass = {
  computedColumnShapes: WorkspaceComputedColumnShape[];
  computedLookupShapes: WorkspaceComputedLookupShape[];
};

export type WorkspaceTableShape = {
  objectMetadataId: string;
  nameSingular: string;
  schemaName: string;
  tableName: string;
  columnShapeByColumnName: Record<string, WorkspaceColumnShape>;
  columnNames: string[];
  relationShapeByFieldName: Record<string, WorkspaceRelationShape>;
  hasDeletedAtColumn: boolean;
  permissionStorageColumnNames?: string[];
  computedColumnShapes?: WorkspaceComputedColumnShape[];
  computedLookupShapes?: WorkspaceComputedLookupShape[];
  storedComputedColumnPasses?: WorkspaceStoredComputedColumnPass[];
  // The ones the write of a record computes itself, as they read that record only
  writeTimeComputedColumnPasses?: WorkspaceStoredComputedColumnPass[];
};
