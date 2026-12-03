import { type Nullable } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemSection } from '@/command-menu-item/types/CommandMenuItemSection';
import { removeCommandMenuSectionHeadingPrefix } from '@/command-menu-item/utils/removeCommandMenuSectionHeadingPrefix';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export type CommandMenuItemWithTargets = {
  label: string;
  creationTargetObjectMetadataId?: Nullable<string>;
  navigationTargetObjectMetadataId?: Nullable<string>;
};

export type CommandMenuItemTargetObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'labelSingular' | 'labelPlural'
>;

export const getCommandMenuItemLabelWithoutSectionHeading = ({
  section,
  sectionHeading,
  commandMenuItem,
  objectMetadataItems,
}: {
  section: CommandMenuItemSection;
  sectionHeading: string;
  commandMenuItem: CommandMenuItemWithTargets;
  objectMetadataItems: CommandMenuItemTargetObjectMetadataItem[];
}) => {
  const labelWithoutHeading = removeCommandMenuSectionHeadingPrefix({
    label: commandMenuItem.label,
    sectionHeading,
  });

  const findObjectMetadataItem = (objectMetadataId: Nullable<string>) =>
    isDefined(objectMetadataId)
      ? objectMetadataItems.find(
          (objectMetadataItem) => objectMetadataItem.id === objectMetadataId,
        )
      : undefined;

  if (section === 'CREATE_RECORD') {
    return (
      findObjectMetadataItem(commandMenuItem.creationTargetObjectMetadataId)
        ?.labelSingular ?? labelWithoutHeading
    );
  }

  if (section === 'GO_TO') {
    return (
      findObjectMetadataItem(commandMenuItem.navigationTargetObjectMetadataId)
        ?.labelPlural ?? labelWithoutHeading
    );
  }

  return labelWithoutHeading;
};
