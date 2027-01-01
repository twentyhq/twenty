import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type ApplicationContentItem } from '@/settings/applications/types/ApplicationContentItem';
import { type ApplicationContentType } from '@/settings/applications/types/ApplicationContentType';
import { getApplicationContentItemPath } from '@/settings/applications/utils/getApplicationContentItemPath';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useApplicationContentItemPath = (
  installedApplicationId: string | undefined,
) => {
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  return ({
    contentType,
    item,
  }: {
    contentType: ApplicationContentType;
    item: Pick<
      ApplicationContentItem,
      'id' | 'universalIdentifier' | 'objectUniversalIdentifier'
    >;
  }) =>
    getApplicationContentItemPath({
      contentType,
      item,
      objectMetadataItems,
      installedApplicationId,
    });
};
