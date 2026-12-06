import { type ViewCardField } from 'src/front-components/types/view-card-field.type';

export type ViewCardRelationTarget = {
  objectNameSingular: string;
  labelIdentifierField: Pick<ViewCardField, 'name' | 'type'> | undefined;
};
