import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

export type FieldsWidgetGroupField = {
  fieldMetadataItem: FieldMetadataItem;
  position: number;
  isVisible: boolean;
  globalIndex: number;
  viewFieldId?: string;
  conditionalAvailability?: ConditionalEvaluationNode | null;
};

export type FieldsWidgetGroup = {
  id: string;
  name: string;
  position: number;
  isVisible: boolean;
  isCollapsedByDefault: boolean;
  fields: FieldsWidgetGroupField[];
};
