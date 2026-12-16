import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterRules = ({
  filters,
  widgetId,
  fieldMetadataItems,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings'>[];
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[];
}) => {
  const isActiveField = (fieldMetadataId: string) =>
    fieldMetadataItems.some(
      ({ id, isActive }) => id === fieldMetadataId && isActive,
    );

  return filters.flatMap(({ id, bindings }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );

    if (
      !isDefined(binding) ||
      !isActiveField(binding.fieldMetadataId) ||
      (isDefined(binding.relationTargetFieldMetadataId) &&
        !isActiveField(binding.relationTargetFieldMetadataId))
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
};
