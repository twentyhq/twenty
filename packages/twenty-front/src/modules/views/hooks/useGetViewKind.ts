import { useCallback } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type View } from '@/views/types/View';
import { getViewKind as computeViewKind } from '@/views/utils/getViewKind';

export const useGetViewKind = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const getViewKind = useCallback(
    (view: Pick<View, 'isPrivate' | 'applicationId'>) =>
      computeViewKind({ view, currentWorkspace }),
    [currentWorkspace],
  );

  return { getViewKind };
};
