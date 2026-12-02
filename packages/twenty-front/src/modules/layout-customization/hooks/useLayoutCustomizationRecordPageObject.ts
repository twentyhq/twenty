import { currentCustomizableRecordPageLayoutSelector } from '@/layout-customization/states/currentCustomizableRecordPageLayoutSelector';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useLayoutCustomizationRecordPageObject = () => {
  const currentCustomizableRecordPageLayout = useAtomStateValue(
    currentCustomizableRecordPageLayoutSelector,
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  return {
    currentPageLayoutId: currentCustomizableRecordPageLayout?.id,
    recordPageLayoutObject: objectMetadataItems.find(
      (item) =>
        item.id === currentCustomizableRecordPageLayout?.objectMetadataId,
    ),
  };
};
