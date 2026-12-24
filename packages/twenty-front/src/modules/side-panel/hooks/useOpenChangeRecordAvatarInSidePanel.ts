import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconUserCircle } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { targetRecordInContextStore } from '@/context-store/utils/targetRecordInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenChangeRecordAvatarInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openChangeRecordAvatarInSidePanel = useCallback(
    ({
      objectMetadataItemId,
      recordId,
    }: {
      objectMetadataItemId: string;
      recordId: string;
    }) => {
      const pageId = v4();

      targetRecordInContextStore({
        store,
        contextStoreInstanceId: pageId,
        objectMetadataItemId,
        recordId,
      });

      navigateSidePanelMenu({
        page: SidePanelPages.ChangeRecordAvatar,
        pageTitle: t`Change avatar`,
        pageIcon: IconUserCircle,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  return { openChangeRecordAvatarInSidePanel };
};
