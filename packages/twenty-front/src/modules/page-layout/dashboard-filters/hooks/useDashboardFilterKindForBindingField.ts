import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { getDashboardFilterKindForBindingField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForBindingField';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { StandardObjectNameSingular } from 'twenty-shared/types';

export const useDashboardFilterKindForBindingField = (
  bindingField: DashboardFilterBindingField,
) => {
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  return getDashboardFilterKindForBindingField({
    bindingField,
    fieldMetadataItemByIdMap,
    workspaceMemberObjectMetadataId: workspaceMemberObjectMetadataItem.id,
  });
};
