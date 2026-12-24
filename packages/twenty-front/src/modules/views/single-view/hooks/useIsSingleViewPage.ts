import { useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';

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
    searchParams.get(SINGLE_VIEW_SEARCH_PARAMETER) === 'true' &&
    searchParams.get('viewId') === contextStoreCurrentViewId
  );
};
