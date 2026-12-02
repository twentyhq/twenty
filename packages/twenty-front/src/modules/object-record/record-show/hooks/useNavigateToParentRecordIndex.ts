import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useNavigateToParentRecordIndex = ({
  objectNamePlural,
  objectNameSingular,
  objectRecordId,
}: {
  objectNamePlural: string;
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contextStoreRecordShowParentView = useAtomComponentStateValue(
    contextStoreRecordShowParentViewComponentState,
  );
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  return useStableCallback(() => {
    const urlViewId = searchParams.get('viewId');
    const parentViewId =
      contextStoreRecordShowParentView?.parentViewObjectNameSingular ===
      objectNameSingular
        ? contextStoreRecordShowParentView.parentViewId
        : undefined;
    const indexPath = getAppPath(
      AppPath.RecordIndexPage,
      { objectNamePlural },
      { viewId: isNonEmptyString(urlViewId) ? urlViewId : parentViewId },
    );
    navigate(indexPath);
    setLastShowPageRecordId(objectRecordId);
  });
};
