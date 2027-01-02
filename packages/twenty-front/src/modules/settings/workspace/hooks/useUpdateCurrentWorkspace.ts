import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import {
  currentWorkspaceState,
  type CurrentWorkspace,
} from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { pendingWorkspaceUpdateState } from '@/settings/workspace/states/pendingWorkspaceUpdateState';
import { type CurrentWorkspaceUpdate } from '@/settings/workspace/types/CurrentWorkspaceUpdate';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const useUpdateCurrentWorkspace = () => {
  const { enqueueToast } = useToast();
  const store = useStore();
  const [updateWorkspace, { loading: isSaving }] = useMutation(
    UpdateWorkspaceDocument,
  );

  const setStoredWorkspace = (update: CurrentWorkspaceUpdate) =>
    store.set(currentWorkspaceState.atom, (workspace) =>
      isDefined(workspace) ? { ...workspace, ...update } : workspace,
    );

  const saveUpdate = async ({
    update,
    lastSavedWorkspace,
  }: {
    update: CurrentWorkspaceUpdate;
    lastSavedWorkspace: CurrentWorkspace;
  }): Promise<void> => {
    try {
      await updateWorkspace({ variables: { input: update } });
    } catch (error) {
      const queuedUpdate = Object.fromEntries(
        Object.entries(
          store.get(pendingWorkspaceUpdateState.atom) ?? {},
        ).filter(([key]) => !(key in update)),
      );

      setStoredWorkspace(
        Object.fromEntries(
          Object.keys(update).map((key) => [
            key,
            lastSavedWorkspace[key as keyof CurrentWorkspaceUpdate],
          ]),
        ),
      );
      enqueueToast(getToastOptionsFromError({ error }));

      if (isEmptyObject(queuedUpdate)) {
        store.set(pendingWorkspaceUpdateState.atom, null);

        return;
      }

      store.set(pendingWorkspaceUpdateState.atom, queuedUpdate);
      await saveUpdate({ update: queuedUpdate, lastSavedWorkspace });

      return;
    }

    const pendingUpdate = store.get(pendingWorkspaceUpdateState.atom);

    if (!isDefined(pendingUpdate) || isDeeplyEqual(pendingUpdate, update)) {
      store.set(pendingWorkspaceUpdateState.atom, null);

      return;
    }

    await saveUpdate({
      update: pendingUpdate,
      lastSavedWorkspace: { ...lastSavedWorkspace, ...update },
    });
  };

  const updateCurrentWorkspace = async (update: CurrentWorkspaceUpdate) => {
    const currentWorkspace = store.get(currentWorkspaceState.atom);

    if (!isDefined(currentWorkspace)) {
      return;
    }

    const pendingUpdate = store.get(pendingWorkspaceUpdateState.atom);
    const mergedUpdate = { ...pendingUpdate, ...update };

    store.set(pendingWorkspaceUpdateState.atom, mergedUpdate);
    setStoredWorkspace(mergedUpdate);

    // a save in flight sends the merged update once it lands
    if (!isDefined(pendingUpdate)) {
      await saveUpdate({
        update: mergedUpdate,
        lastSavedWorkspace: currentWorkspace,
      });
    }
  };

  return { updateCurrentWorkspace, isSaving };
};
