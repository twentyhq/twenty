import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';

export const isFieldCompatibleWithDashboardFilter = ({
  field,
  filter,
}: {
  field: Pick<FieldMetadataItem, 'type' | 'relation'>;
  filter: DashboardFilterKind;
}) => {
  const fieldKind = getDashboardFilterKindForField(field);

  return (
    fieldKind?.type === filter.type &&
    fieldKind.targetObjectMetadataId === (filter.targetObjectMetadataId ?? null)
  );
};
