import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { workspaceAppearanceSavesState } from '@/settings/workspace/states/workspaceAppearanceSavesState';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const useOptimisticWorkspaceUpdate = () => {
  const store = useStore();
  const [updateWorkspace] = useMutation(UpdateWorkspaceDocument);

  const applyToCurrentWorkspace = (values: WorkspaceAppearance) =>
    store.set(currentWorkspaceState.atom, (workspace) =>
      isDefined(workspace) ? { ...workspace, ...values } : workspace,
    );

  const saveQueuedAppearance = async (): Promise<void> => {
    if (isEmptyObject(store.get(workspaceAppearanceSavesState.atom).queued)) {
      const { confirmed } = store.get(workspaceAppearanceSavesState.atom);

      store.set(workspaceAppearanceSavesState.atom, (saves) => ({
        ...saves,
        isSaving: false,
      }));
      applyToCurrentWorkspace(confirmed);

      return;
    }

    const { queued } = store.get(workspaceAppearanceSavesState.atom);

    store.set(workspaceAppearanceSavesState.atom, (saves) => ({
      ...saves,
      queued: {},
    }));

    try {
      const result = await updateWorkspace({ variables: { input: queued } });

      if (isDefined(result.error)) {
        throw result.error;
      }

      store.set(workspaceAppearanceSavesState.atom, (saves) => ({
        ...saves,
        confirmed: { ...saves.confirmed, ...queued },
      }));
    } catch (error) {
      logError(error);
    }

    return saveQueuedAppearance();
  };

  const updateWorkspaceOptimistically = async ({
    update,
    rollback,
  }: {
    update: WorkspaceAppearance;
    rollback: WorkspaceAppearance;
  }) => {
    const saves = store.get(workspaceAppearanceSavesState.atom);

    store.set(workspaceAppearanceSavesState.atom, {
      isSaving: true,
      queued: { ...saves.queued, ...update },
      confirmed: saves.isSaving
        ? { ...rollback, ...saves.confirmed }
        : rollback,
    });
    applyToCurrentWorkspace(update);

    if (!saves.isSaving) {
      await saveQueuedAppearance();
    }
  };

  return { updateWorkspaceOptimistically };
};
