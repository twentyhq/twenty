import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useNavigateToParentRecordIndex = ({
  objectNamePlural,
  objectRecordId,
}: {
  objectNamePlural: string;
  objectRecordId: string;
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  return useStableCallback(() => {
    const indexPath = getAppPath(
      AppPath.RecordIndexPage,
      { objectNamePlural },
      { viewId: searchParams.get('viewId') },
    );
    navigate(indexPath);
    setLastShowPageRecordId(objectRecordId);
  });
};
