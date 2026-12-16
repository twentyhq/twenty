import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { getDashboardFilterKindForBindingField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForBindingField';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { StandardObjectNameSingular } from 'twenty-shared/types';

export const useDashboardFilterKindForBindingField = (
  bindingField: DashboardFilterBindingField,
) => {
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });

  return getDashboardFilterKindForBindingField({
    bindingField,
    fieldMetadataItems: flattenedFieldMetadataItems,
    workspaceMemberObjectMetadataId: workspaceMemberObjectMetadataItem.id,
  });
};
