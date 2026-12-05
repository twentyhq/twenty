import { type MetadataSchema } from 'twenty-client-sdk/metadata';

import { type ViewCardFieldOption } from 'src/front-components/types/view-card-field-option.type';
import { type ViewCardRelationTarget } from 'src/front-components/types/view-card-relation-target.type';

export type ViewCardField = {
  id: string;
  name: string;
  label: string;
  type: MetadataSchema.FieldMetadataType;
  options: ViewCardFieldOption[];
  settings: Record<string, unknown> | undefined;
  relationTarget: ViewCardRelationTarget | undefined;
};
