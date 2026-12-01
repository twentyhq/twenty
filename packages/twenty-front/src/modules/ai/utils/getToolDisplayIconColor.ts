import { isNonEmptyString } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { type ThemeColor } from 'twenty-ui/theme';

import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { getObjectColorWithFallback } from '@/object-metadata/utils/getObjectColorWithFallback';

export const getToolDisplayIconColor = ({
  toolName,
  displayContext,
}: {
  toolName: string;
  displayContext: ToolDisplayContext;
}): ThemeColor | undefined => {
  const indexEntry = displayContext.indexByName.get(toolName);

  if (
    indexEntry?.category !== ToolCategory.DATABASE_CRUD ||
    !isNonEmptyString(indexEntry.objectName)
  ) {
    return undefined;
  }

  const objectMetadataItem = displayContext.objectMetadataItems.find(
    (metadataItem) => metadataItem.nameSingular === indexEntry.objectName,
  );

  return isDefined(objectMetadataItem)
    ? getObjectColorWithFallback(objectMetadataItem)
    : undefined;
};
