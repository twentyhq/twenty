import { type FieldMetadataType } from 'twenty-shared/types';

export type ConflictingFieldValue = string | number | boolean | Date;

export type ConflictingProperty = {
  fullPath: string;
  column: string;
  fieldType: FieldMetadataType;
};

export type ConflictingFieldGroup = {
  baseFields: string[];
  conflictingProperties: ConflictingProperty[];
  isIgnoringDeletedRecords?: boolean;
};
