import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isDefined } from 'twenty-shared/utils';
import { type UpdatePageLayoutWithTabsInput } from '~/generated-metadata/graphql';

export const convertPageLayoutFiltersToUpdateInput = ({
  filters,
}: {
  filters: NonNullable<DraftPageLayout['filters']>;
}): NonNullable<UpdatePageLayoutWithTabsInput['filters']> =>
  filters.map((filter) => ({
    id: filter.id,
    type: filter.type,
    label: filter.label,
    position: filter.position,
    icon: filter.icon ?? null,
    fieldMetadataId: filter.fieldMetadataId ?? null,
    targetObjectMetadataId: filter.targetObjectMetadataId ?? null,
    defaultValue: isDefined(filter.defaultValue)
      ? {
          operand: filter.defaultValue.operand,
          value: filter.defaultValue.value,
        }
      : null,
    bindings: filter.bindings.map(
      ({
        pageLayoutWidgetId,
        fieldMetadataId,
        relationTargetFieldMetadataId,
        subFieldName,
      }) => ({
        pageLayoutWidgetId,
        fieldMetadataId,
        relationTargetFieldMetadataId: relationTargetFieldMetadataId ?? null,
        subFieldName: subFieldName ?? null,
      }),
    ),
  }));
