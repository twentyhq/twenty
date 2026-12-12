import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { type FieldsWidgetGroupField } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

type FilterFieldsWidgetGroupFieldsByConditionalAvailabilityParams = {
  groupFields: FieldsWidgetGroupField[];
  context: WidgetVisibilityContext;
  fields: ExpressionFieldDescriptor[];
};

export const filterFieldsWidgetGroupFieldsByConditionalAvailability = ({
  groupFields,
  context,
  fields,
}: FilterFieldsWidgetGroupFieldsByConditionalAvailabilityParams): FieldsWidgetGroupField[] =>
  groupFields
    .filter((groupField) =>
      evaluateConditionalEvaluationNode({
        node: groupField.conditionalAvailability,
        context,
        fields,
      }),
    )
    .map((groupField, index) => ({ ...groupField, globalIndex: index }));
