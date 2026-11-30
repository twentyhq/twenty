import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { type ConditionalAvailabilityFilterVariable } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterVariable';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import { type FieldMetadataType } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';
import { type SelectOption } from 'twenty-ui/primitives/input';

export type ConditionalAvailabilityFilterField = {
  key: ConditionalAvailabilityFilterVariable;
  field?: ExpressionFieldNode;
  fieldType?: FieldMetadataType;
  objectLabelSingular?: string;
  label: string;
  Icon: IconComponent;
  operators?: ConditionalAvailabilityFilterOperator[];
  options: SelectOption<string>[];
};
