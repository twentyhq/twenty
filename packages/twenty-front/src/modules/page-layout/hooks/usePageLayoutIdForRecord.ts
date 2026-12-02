import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { type DashboardRecord } from '@/dashboards/types/DashboardRecord';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { type TargetRecordIdentifier } from '@/ui/layout/contexts/TargetRecordIdentifier';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const usePageLayoutIdForRecord = ({
  id,
  targetObjectNameSingular,
}: TargetRecordIdentifier) => {
  const isDashboard =
    targetObjectNameSingular === StandardObjectNameSingular.Dashboard;

  const { record } = useFindOneRecord<DashboardRecord>({
    objectNameSingular: targetObjectNameSingular,
    objectRecordId: id,
    withSoftDeleted: true,
    skip: !isDashboard,
  });

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: targetObjectNameSingular,
  });

  const recordPageLayout = useAtomFamilySelectorValue(
    recordPageLayoutByObjectMetadataIdFamilySelector,
    { objectMetadataId: objectMetadataItem.id },
  );

  if (isDashboard) {
    return {
      pageLayoutId: record?.pageLayoutId ?? null,
    };
  }

  const pageLayoutId = isDefined(recordPageLayout) ? recordPageLayout.id : null;

  return {
    pageLayoutId,
  };
};
