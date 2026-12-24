import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToParentRecordIndex = ({
  objectNamePlural,
  objectRecordId,
}: {
  objectNamePlural: string;
  objectRecordId: string;
}) => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const navigateApp = useNavigateApp();
  const contextStoreInstanceId = useContextStoreInstanceId();
  const [searchParams] = useSearchParams();
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  return () => {
    const isIndexOpenInFirstPane =
      pane?.panePosition === 'second' &&
      pane.getLocation('first')?.pathname ===
        getAppPath(AppPath.RecordIndexPage, { objectNamePlural });

    if (isIndexOpenInFirstPane) {
      pane.closeSecondPane();

      return;
    }

    const urlViewId = searchParams.get('viewId');
    const parentView = store.get(
      contextStoreRecordShowParentViewComponentState.atomFamily({
        instanceId: contextStoreInstanceId,
      }),
    );

    navigateApp(
      AppPath.RecordIndexPage,
      { objectNamePlural },
      isNonEmptyString(urlViewId)
        ? {
            viewId: urlViewId,
            [SINGLE_VIEW_SEARCH_PARAMETER]:
              searchParams.get(SINGLE_VIEW_SEARCH_PARAMETER) ?? undefined,
          }
        : {
            viewId: parentView?.parentViewId,
            [SINGLE_VIEW_SEARCH_PARAMETER]:
              parentView?.isParentViewOpenedAlone === true ? 'true' : undefined,
          },
    );
    setLastShowPageRecordId(objectRecordId);
  };
};
