import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';

export const useRecordShowPageRoute = () => {
  const {
    objectNameSingular,
    objectRecordId,
    '*': splitViewSecondPanePathname,
  } = useParams();
  const { objectMetadataItems } = useObjectMetadataItems();
  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.nameSingular === objectNameSingular,
  );

  return {
    objectNameSingular,
    objectRecordId,
    objectMetadataItem,
    hasSplitViewSuffix: isDefined(splitViewSecondPanePathname),
  };
};
