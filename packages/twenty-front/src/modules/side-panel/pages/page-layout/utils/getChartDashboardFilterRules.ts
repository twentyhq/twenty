import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getChartDashboardFilterRules = ({
  filters,
  widgetId,
  fieldMetadataItems,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings'>[];
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[];
}) =>
  filters.flatMap(({ id, bindings }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );
    const fieldMetadataItem = fieldMetadataItems.find(
      (fieldMetadataItem) => fieldMetadataItem.id === binding?.fieldMetadataId,
    );

    if (!isDefined(fieldMetadataItem) || !fieldMetadataItem.isActive) {
      return [];
    }

    return [{ filterId: id, fieldMetadataId: fieldMetadataItem.id }];
  });
