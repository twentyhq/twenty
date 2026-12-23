import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconUserCircle } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { targetRecordInContextStore } from '@/context-store/utils/targetRecordInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { getChangeRecordAvatarDropdownId } from '@/side-panel/pages/change-record-avatar/utils/getChangeRecordAvatarDropdownId';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';

export const useOpenChangeRecordAvatarInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();
  const { openDropdown } = useOpenDropdown();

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

      openDropdown({
        dropdownComponentInstanceIdFromProps:
          getChangeRecordAvatarDropdownId(pageId),
      });
    },
    [navigateSidePanelMenu, openDropdown, store, t],
  );

  return { openChangeRecordAvatarInSidePanel };
};
