import { useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { VIEW_ONLY_SEARCH_PARAMETER } from '@/views/constants/ViewOnlySearchParameter';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';

export const useIsSingleViewPage = () => {
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const isAllViewsEnabled = useIsAllViewsEnabled(objectNameSingular);
  const [searchParams] = useSearchParams();
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  return (
    isAllViewsEnabled &&
    isDefined(contextStoreCurrentViewId) &&
    searchParams.get(VIEW_ONLY_SEARCH_PARAMETER) === 'true' &&
    searchParams.get('viewId') === contextStoreCurrentViewId
  );
};
