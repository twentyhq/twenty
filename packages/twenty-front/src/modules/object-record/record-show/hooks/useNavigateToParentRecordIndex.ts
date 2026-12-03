import { useStore } from 'jotai';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { recordShowParentViewFamilyState } from '@/object-record/record-show/states/recordShowParentViewFamilyState';
import { getParentRecordIndexPath } from '@/object-record/record-show/utils/getParentRecordIndexPath';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useNavigateToParentRecordIndex = ({
  objectNamePlural,
  objectRecordId,
}: {
  objectNamePlural: string;
  objectRecordId: string;
}) => {
  const store = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  // oxlint-disable-next-line twenty/no-navigate-prefer-link
  return () => {
    navigate(
      getParentRecordIndexPath({
        objectNamePlural,
        urlViewId: searchParams.get('viewId'),
        parentViewId: store.get(
          recordShowParentViewFamilyState.atomFamily(objectRecordId),
        )?.parentViewId,
      }),
    );
    setLastShowPageRecordId(objectRecordId);
  };
};
