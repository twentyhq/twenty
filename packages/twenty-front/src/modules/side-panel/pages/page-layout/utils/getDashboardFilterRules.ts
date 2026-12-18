import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDashboardFilterBindingFilteredFieldOnObject } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredFieldOnObject';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterRules = ({
  filters,
  widgetId,
  objectMetadataId,
  fieldMetadataItemByIdMap,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings'>[];
  widgetId: string;
  objectMetadataId: string;
  fieldMetadataItemByIdMap: Map<
    string,
    Pick<FieldMetadataItem, 'objectMetadataId' | 'isActive' | 'relation'>
  >;
}) =>
  filters.flatMap(({ id, bindings }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );

    if (
      !isDefined(binding) ||
      !isDefined(
        getDashboardFilterBindingFilteredFieldOnObject({
          bindingField: binding,
          objectMetadataId,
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
