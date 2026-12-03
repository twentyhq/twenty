import { COMMAND_MENU_SECTION_PREVIEW_ITEM_COUNT } from '@/command-menu-item/constants/CommandMenuSectionPreviewItemCount';
import { type CommandMenuItemSection } from '@/command-menu-item/types/CommandMenuItemSection';
import {
  type CommandMenuItemTargetObjectMetadataItem,
  type CommandMenuItemWithTargets,
  getCommandMenuItemLabelWithoutSectionHeading,
} from '@/command-menu-item/utils/getCommandMenuItemLabelWithoutSectionHeading';

export const getCommandMenuItemSectionPreview = ({
  section,
  sectionHeading,
  commandMenuItems,
  objectMetadataItems,
}: {
  section: CommandMenuItemSection;
  sectionHeading: string;
  commandMenuItems: CommandMenuItemWithTargets[];
  objectMetadataItems: CommandMenuItemTargetObjectMetadataItem[];
}): string => {
  const previewLabels = commandMenuItems
    .slice(0, COMMAND_MENU_SECTION_PREVIEW_ITEM_COUNT)
    .map((commandMenuItem) =>
      getCommandMenuItemLabelWithoutSectionHeading({
        section,
        sectionHeading,
        commandMenuItem,
        objectMetadataItems,
      }),
    );

  const hasMoreItems =
    commandMenuItems.length > COMMAND_MENU_SECTION_PREVIEW_ITEM_COUNT;

  return `${previewLabels.join(', ')}${hasMoreItems ? '…' : ''}`;
};
