import { useAtomValue } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const useLayoutCustomizationRecordPageObject = () => {
  const currentPageLayoutId = useAtomStateValue(currentPageLayoutIdState);
  const persistedPageLayout = useAtomValue(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: currentPageLayoutId ?? '',
    }),
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  if (
    !isDefined(currentPageLayoutId) ||
    persistedPageLayout?.type !== PageLayoutType.RECORD_PAGE
  ) {
    return { currentPageLayoutId, recordPageLayoutObject: undefined };
  }

  return {
    currentPageLayoutId,
    recordPageLayoutObject: objectMetadataItems.find(
      (item) => item.id === persistedPageLayout.objectMetadataId,
    ),
  };
};
