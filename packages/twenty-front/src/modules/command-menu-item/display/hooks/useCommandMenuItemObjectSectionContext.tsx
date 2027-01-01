import { capitalize, isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';
import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';

export const useCommandMenuItemObjectSectionContext = ():
  | SidePanelGroupContext
  | undefined => {
  const theme = useTheme();
  const { objectMetadataItem } = useContextStoreObjectMetadataItem();

  if (!isDefined(objectMetadataItem)) {
    return undefined;
  }

  return {
    icon: (
      <ObjectMetadataIcon
        objectMetadataItem={objectMetadataItem}
        size={theme.icon.size.md}
      />
    ),
    label: capitalize(objectMetadataItem.labelPlural),
  };
};
