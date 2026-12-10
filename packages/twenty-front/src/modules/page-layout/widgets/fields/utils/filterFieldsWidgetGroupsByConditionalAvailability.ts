import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { filterFieldsWidgetGroupFieldsByConditionalAvailability } from '@/page-layout/widgets/fields/utils/filterFieldsWidgetGroupFieldsByConditionalAvailability';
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
      fields: filterFieldsWidgetGroupFieldsByConditionalAvailability({
        groupFields: group.fields,
        context,
        fields,
      }).map((groupField) => ({ ...groupField, globalIndex: globalIndex++ })),
    }))
    .filter((group) => group.fields.length > 0);
};
