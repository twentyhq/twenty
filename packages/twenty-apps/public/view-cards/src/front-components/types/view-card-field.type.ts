import { type MetadataSchema } from 'twenty-client-sdk/metadata';
import { type ThemeColor } from 'twenty-ui/theme';

export type ViewCardFieldOption = {
  value: string;
  label: string;
  color: ThemeColor;
};

export type ViewCardRelationTarget = {
  objectNameSingular: string;
  labelIdentifierField: Pick<ViewCardField, 'name' | 'type'> | undefined;
};

export type ViewCardField = {
  id: string;
  name: string;
  label: string;
  type: MetadataSchema.FieldMetadataType;
  options: ViewCardFieldOption[];
  settings: Record<string, unknown> | undefined;
  relationType: MetadataSchema.RelationType | undefined;
  relationTarget: ViewCardRelationTarget | undefined;
};
