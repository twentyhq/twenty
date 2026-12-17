import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDashboardFilterBindingFilteredField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredField';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterRules = ({
  filters,
  widgetId,
  fieldMetadataItemByIdMap,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings'>[];
  widgetId: string;
  fieldMetadataItemByIdMap: Map<
    string,
    Pick<FieldMetadataItem, 'isActive' | 'relation'>
  >;
}) =>
  filters.flatMap(({ id, bindings }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );

    if (
      !isDefined(binding) ||
      !isDefined(
        getDashboardFilterBindingFilteredField({
          bindingField: binding,
          fieldMetadataItemByIdMap,
        }),
      )
    ) {
      return [];
    }

    return [
      {
        filterId: id,
        bindingField: {
          fieldMetadataId: binding.fieldMetadataId,
          relationTargetFieldMetadataId:
            binding.relationTargetFieldMetadataId ?? null,
          subFieldName: binding.subFieldName ?? null,
        },
      },
    ];
  });
