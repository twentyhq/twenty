import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';
import { isDashboardFilterOfKind } from '@/page-layout/dashboard-filters/utils/isDashboardFilterOfKind';

export const isFieldCompatibleWithDashboardFilter = ({
  field,
  filter,
}: {
  field: Pick<FieldMetadataItem, 'type' | 'relation'>;
  filter: DashboardFilterKind;
}) =>
  isDashboardFilterOfKind({
    filter,
    kind: getDashboardFilterKindForField(field),
  });
