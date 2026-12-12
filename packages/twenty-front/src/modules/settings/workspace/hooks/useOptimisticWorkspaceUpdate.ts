import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import {
  isWorkspaceAccentColor,
  isWorkspaceUiScale,
} from 'twenty-shared/workspace';
import { useToast } from 'twenty-ui/components/feedback';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { pendingWorkspaceAppearanceState } from '@/settings/workspace/states/pendingWorkspaceAppearanceState';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';

const isSameAppearance = ({
  appearance,
  otherAppearance,
}: {
  appearance: WorkspaceAppearance;
  otherAppearance: WorkspaceAppearance;
}) =>
  appearance.accentColor === otherAppearance.accentColor &&
  appearance.uiScale === otherAppearance.uiScale;

export const useOptimisticWorkspaceUpdate = () => {
  const { enqueueToast } = useToast();
  const store = useStore();
  const [updateWorkspace] = useMutation(UpdateWorkspaceDocument);

  const setStoredAppearance = (appearance: WorkspaceAppearance) =>
    store.set(currentWorkspaceState.atom, (workspace) =>
      isDefined(workspace) ? { ...workspace, ...appearance } : workspace,
    );

  const saveAppearance = async ({
    appearance,
    lastSavedAppearance,
  }: {
    appearance: WorkspaceAppearance;
    lastSavedAppearance: WorkspaceAppearance;
  }): Promise<void> => {
    try {
      await updateWorkspace({ variables: { input: appearance } });
    } catch (error) {
      store.set(pendingWorkspaceAppearanceState.atom, null);
      setStoredAppearance(lastSavedAppearance);
      enqueueToast(getToastOptionsFromError({ error }));

      return;
    }

    const pendingAppearance = store.get(pendingWorkspaceAppearanceState.atom);

    if (
      !isDefined(pendingAppearance) ||
      isSameAppearance({
        appearance: pendingAppearance,
        otherAppearance: appearance,
      })
    ) {
      store.set(pendingWorkspaceAppearanceState.atom, null);

      return;
    }

    await saveAppearance({
      appearance: pendingAppearance,
      lastSavedAppearance: { ...lastSavedAppearance, ...appearance },
    });
  };

  const updateWorkspaceOptimistically = async (update: WorkspaceAppearance) => {
    const currentWorkspace = store.get(currentWorkspaceState.atom);
    const storedAppearance: WorkspaceAppearance = {
      accentColor: isWorkspaceAccentColor(currentWorkspace?.accentColor)
        ? currentWorkspace.accentColor
        : undefined,
      uiScale: isWorkspaceUiScale(currentWorkspace?.uiScale)
        ? currentWorkspace.uiScale
        : undefined,
    };
    const pendingAppearance = store.get(pendingWorkspaceAppearanceState.atom);
    const appearance = { ...pendingAppearance, ...update };

    store.set(pendingWorkspaceAppearanceState.atom, appearance);
    setStoredAppearance(appearance);

    if (!isDefined(pendingAppearance)) {
      await saveAppearance({
        appearance,
        lastSavedAppearance: storedAppearance,
      });
    }
  };

  return { updateWorkspaceOptimistically };
};
