import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';

export const isDashboardFilterOfKind = ({
  filter,
  kind,
}: {
  filter: DashboardFilterKind;
  kind: DashboardFilterKind | undefined;
}) =>
  kind?.type === filter.type &&
  kind.targetObjectMetadataId === (filter.targetObjectMetadataId ?? null);
