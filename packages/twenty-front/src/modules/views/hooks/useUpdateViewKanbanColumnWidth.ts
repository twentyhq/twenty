import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { usePerformViewApiUpdate } from '@/views/hooks/internal/usePerformViewApiUpdate';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetViewPersistTarget } from '@/views/view-draft/hooks/useGetViewPersistTarget';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useUpdateViewKanbanColumnWidth = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const { performViewApiUpdate } = usePerformViewApiUpdate();
  const { getViewPersistTarget } = useGetViewPersistTarget();
  const { setViewDraftSettings } = useUpdateViewDraft();

  const updateViewKanbanColumnWidth = useCallback(
    async (kanbanColumnWidth: number) => {
      const persistTarget = getViewPersistTarget(contextStoreCurrentViewId);

      if (persistTarget.target === 'none') {
        return;
      }

      if (persistTarget.target === 'pageLayoutDraft') {
        persistTarget.widgetContext.updateViewDraft({ kanbanColumnWidth });
        return;
      }

      if (!canPersistChanges || !isDefined(contextStoreCurrentViewId)) {
        return;
      }

      if (persistTarget.target === 'viewDraft') {
        setViewDraftSettings({
          viewId: contextStoreCurrentViewId,
          settings: { kanbanColumnWidth },
        });

        return;
      }

      await performViewApiUpdate({
        id: contextStoreCurrentViewId,
        input: {
          kanbanColumnWidth,
        },
      });
    },
    [
      canPersistChanges,
      contextStoreCurrentViewId,
      performViewApiUpdate,
      getViewPersistTarget,
      setViewDraftSettings,
    ],
  );

  return {
    updateViewKanbanColumnWidth,
  };
};
