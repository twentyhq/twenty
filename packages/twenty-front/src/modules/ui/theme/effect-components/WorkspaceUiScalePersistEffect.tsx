import { useEffect } from 'react';
import { isWorkspaceUiScale } from 'twenty-shared/workspace';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { workspacePublicDataState } from '@/auth/states/workspacePublicDataState';
import { persistedWorkspaceUiScaleState } from '@/ui/theme/states/persistedWorkspaceUiScaleState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const WorkspaceUiScalePersistEffect = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const workspacePublicData = useAtomStateValue(workspacePublicDataState);
  const setPersistedWorkspaceUiScale = useSetAtomState(
    persistedWorkspaceUiScaleState,
  );

  const uiScale = currentWorkspace?.uiScale ?? workspacePublicData?.uiScale;

  useEffect(() => {
    if (isWorkspaceUiScale(uiScale)) {
      setPersistedWorkspaceUiScale(uiScale);
    }
  }, [uiScale, setPersistedWorkspaceUiScale]);

  return null;
};
