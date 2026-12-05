import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { type ChartRecordFilter } from 'twenty-shared/types';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

type DraftPageLayoutFilter = ReturnType<
  typeof getDraftPageLayoutFilters
>[number];

export const getDraftDashboardFilterRulesForChart = ({
  widgetId,
  timeZone,
  draftPageLayoutFilters,
  fieldMetadataItems,
}: {
  widgetId: string;
  timeZone: string;
  draftPageLayoutFilters: (Pick<
    DraftPageLayoutFilter,
    'bindings' | 'defaultValue'
  > & { input: Pick<DraftPageLayoutFilter['input'], 'id'> })[];
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}): ChartRecordFilter[] =>
  buildPageFilterRecordFilters({
    bindings: draftPageLayoutFilters.flatMap(({ input, bindings }) => {
      const binding = bindings.find(
        ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
      );
      const field = fieldMetadataItems.find(
        ({ id }) => id === binding?.fieldMetadataId,
      );

      return isDefined(field) && field.isActive
        ? [
            {
              pageLayoutFilterId: input.id,
              fieldMetadataId: field.id,
              fieldType: field.type,
            },
          ]
        : [];
    }),
    values: draftPageLayoutFilters.flatMap(({ input, defaultValue }) =>
      isDefined(defaultValue)
        ? [
            {
              pageLayoutFilterId: input.id,
              operand: defaultValue.operand,
              value: defaultValue.value,
            },
          ]
        : [],
    ),
    timeZone,
  });
