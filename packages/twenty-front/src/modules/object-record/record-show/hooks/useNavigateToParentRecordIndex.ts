import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useStore } from 'jotai';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { getParentRecordIndexPath } from '@/object-record/record-show/utils/getParentRecordIndexPath';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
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
  const store = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const parentViewAtom = useAtomComponentStateCallbackState(
    contextStoreRecordShowParentViewComponentState,
  );
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  return useStableCallback(() => {
    const indexPath = getParentRecordIndexPath({
      objectNamePlural,
      objectNameSingular,
      urlViewId: searchParams.get('viewId'),
      parentView: store.get(parentViewAtom),
    });
    navigate(indexPath);
    setLastShowPageRecordId(objectRecordId);
  });
};
