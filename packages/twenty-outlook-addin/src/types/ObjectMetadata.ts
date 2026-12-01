import { type FieldMetadataType } from 'twenty-shared/types';

export type FieldOption = {
  value: string;
  label: string;
};

export type FieldRelation = {
  type: 'MANY_TO_ONE' | 'ONE_TO_MANY';
  targetObjectMetadata: { nameSingular: string };
};

export type FieldMetadata = {
  id: string;
  name: string;
  label: string;
  icon: string | null;
  type: FieldMetadataType;
  isSystem: boolean;
  isActive: boolean;
  options: FieldOption[] | null;
  settings: { joinColumnName?: string | null } | null;
  relation: FieldRelation | null;
};

export type ObjectMetadata = {
  nameSingular: string;
  namePlural: string;
  labelSingular: string;
  icon: string | null;
  isSystem: boolean;
  labelIdentifierFieldMetadataId: string | null;
  fieldsList: FieldMetadata[];
};
