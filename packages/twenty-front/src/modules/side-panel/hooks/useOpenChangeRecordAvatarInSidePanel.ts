import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconUserCircle } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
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
      const pageContextStoreInstanceKey = { instanceId: pageId };

      store.set(
        contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
          pageContextStoreInstanceKey,
        ),
        objectMetadataItemId,
      );
      store.set(
        contextStoreTargetedRecordsRuleComponentState.atomFamily(
          pageContextStoreInstanceKey,
        ),
        { mode: 'selection', selectedRecordIds: [recordId] },
      );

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
