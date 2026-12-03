import { useStore } from 'jotai';
import { useLocation, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { recordShowParentViewFamilyState } from '@/object-record/record-show/states/recordShowParentViewFamilyState';
import { getAdjacentRecordPath } from '@/object-record/record-show/utils/getAdjacentRecordPath';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useNavigateToAdjacentRecord = ({
  objectNameSingular,
  objectRecordId,
}: {
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const store = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const workspaceSurface = useWorkspaceSurface();
  const isRoutedSidePanel =
    workspaceSurface.type === 'side-panel' &&
    workspaceSurface.ownsRouteLocation;

  // oxlint-disable-next-line twenty/no-navigate-prefer-link
  return (adjacentRecordId: string | undefined) => {
    if (!isDefined(adjacentRecordId)) {
      return;
    }

    store.set(
      recordShowParentViewFamilyState.atomFamily(adjacentRecordId),
      store.get(recordShowParentViewFamilyState.atomFamily(objectRecordId)),
    );

    navigate(
      getAdjacentRecordPath({
        objectNameSingular,
        recordId: adjacentRecordId,
        location,
      }),
      isRoutedSidePanel ? { replace: true } : undefined,
    );
  };
};
