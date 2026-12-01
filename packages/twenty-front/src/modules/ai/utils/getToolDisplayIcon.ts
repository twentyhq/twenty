import { isNonEmptyString } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import { type IconComponent } from 'twenty-ui/icon';

import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { getToolIcon } from '@/ai/utils/getToolIcon';

export const getToolDisplayIcon = ({
  toolName,
  displayContext,
  getIcon,
}: {
  toolName: string;
  displayContext: ToolDisplayContext;
  getIcon: (iconKey?: string | null) => IconComponent;
}): IconComponent => {
  const indexEntry = displayContext.indexByName.get(toolName);
  const hasToolSpecificIcon =
    isNonEmptyString(indexEntry?.icon) &&
    indexEntry.category !== ToolCategory.ACTION;

  return hasToolSpecificIcon
    ? getIcon(indexEntry?.icon)
    : getToolIcon(toolName);
};
