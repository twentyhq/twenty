import { type ViewCardField } from 'src/front-components/types/view-card-field.type';

export type ViewCardColumn = {
  field: ViewCardField;
  width: number;
  isLabelIdentifier: boolean;
};
