import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isDefined } from 'twenty-shared/utils';
import { type UpdatePageLayoutWithTabsInput } from '~/generated-metadata/graphql';

export const convertPageLayoutFiltersToUpdateInput = ({
  filters,
  tabs,
}: {
  filters: NonNullable<DraftPageLayout['filters']>;
  tabs: DraftPageLayout['tabs'];
}): NonNullable<UpdatePageLayoutWithTabsInput['filters']> => {
  const savedWidgetIds = new Set(
    tabs
      .filter((tab) => tab.isActive)
      .flatMap(({ widgets }) => widgets.map(({ id }) => id)),
  );

  return filters.map((filter) => ({
    id: filter.id,
    type: filter.type,
    label: filter.label,
    position: filter.position,
    icon: filter.icon ?? null,
    defaultValue: isDefined(filter.defaultValue)
      ? {
          operand: filter.defaultValue.operand,
          value: filter.defaultValue.value,
        }
      : null,
    bindings: filter.bindings
      .filter(({ pageLayoutWidgetId }) =>
        savedWidgetIds.has(pageLayoutWidgetId),
      )
      .map(({ pageLayoutWidgetId, fieldMetadataId }) => ({
        pageLayoutWidgetId,
        fieldMetadataId,
      })),
  }));
};
