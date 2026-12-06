import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

type FilterFieldsWidgetGroupsByConditionalAvailabilityParams = {
  groups: FieldsWidgetGroup[];
  context: WidgetVisibilityContext;
  fields: ExpressionFieldDescriptor[];
};

export const filterFieldsWidgetGroupsByConditionalAvailability = ({
  groups,
  context,
  fields,
}: FilterFieldsWidgetGroupsByConditionalAvailabilityParams): FieldsWidgetGroup[] => {
  let globalIndex = 0;

  return groups
    .map((group) => ({
      ...group,
      fields: group.fields
        .filter((field) =>
          evaluateConditionalEvaluationNode({
            node: field.conditionalAvailability,
            context,
            fields,
          }),
        )
        .map((field) => ({ ...field, globalIndex: globalIndex++ })),
    }))
    .filter((group) => group.fields.length > 0);
};
