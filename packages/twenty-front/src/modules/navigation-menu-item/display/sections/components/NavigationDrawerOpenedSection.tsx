import { useIdentifyActiveNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useIdentifyActiveNavigationMenuItems';
import { NavigationDrawerSectionForObjectMetadataItems } from '@/object-metadata/components/NavigationDrawerSectionForObjectMetadataItems';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { NavigationDrawerOpenedSectionCollapsible } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerOpenedSectionCollapsible';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const NavigationDrawerOpenedSection = () => {
  const { t } = useLingui();

  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();

  const { objectMetadataIdForOpenedSection } =
    useIdentifyActiveNavigationMenuItems();

  const objectMetadataItem = activeObjectMetadataItems.find(
    (item) => item.id === objectMetadataIdForOpenedSection,
  );

  const [lastObjectMetadataItem, setLastObjectMetadataItem] =
    useState(objectMetadataItem);

  if (
    isDefined(objectMetadataItem) &&
    objectMetadataItem !== lastObjectMetadataItem
  ) {
    setLastObjectMetadataItem(objectMetadataItem);
  }

  const displayedObjectMetadataItem =
    objectMetadataItem ?? lastObjectMetadataItem;

  return (
    <NavigationDrawerOpenedSectionCollapsible
      isOpen={isDefined(objectMetadataItem)}
    >
      {isDefined(displayedObjectMetadataItem) && (
        <NavigationDrawerSectionForObjectMetadataItems
          sectionTitle={t`Opened`}
          objectMetadataItems={[displayedObjectMetadataItem]}
        />
      )}
    </NavigationDrawerOpenedSectionCollapsible>
  );
};
