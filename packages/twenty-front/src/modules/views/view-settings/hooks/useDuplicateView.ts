import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useCreatePrivateViewCopy } from '@/views/view-settings/hooks/useCreatePrivateViewCopy';

export const useDuplicateView = ({
  changeView,
}: {
  changeView: (viewId: string) => void;
}) => {
  const store = useStore();
  const { createPrivateViewCopy } = useCreatePrivateViewCopy({ changeView });

  const duplicateView = useCallback(
    async (viewId: string) => {
      const view = store.get(viewsSelector.atom).find(findById(viewId));

      if (!isDefined(view)) {
        return;
      }

      const viewName = view.name;

      await createPrivateViewCopy({ view, name: t`${viewName} copy` });
    },
    [createPrivateViewCopy, store],
  );

  return { duplicateView };
};
