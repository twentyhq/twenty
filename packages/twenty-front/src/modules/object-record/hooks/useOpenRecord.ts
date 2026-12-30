import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { openRecordInPreferenceState } from '@/workspace-member/states/openRecordInPreferenceState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import {
  ObjectOpenRecordIn,
  OpenRecordIn,
  SidePanelPages,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

type OpenRecordParams = {
  objectNameSingular: string;
  recordId: string;
  isNewRecord?: boolean;
  shouldResetSidePanelNavigationStack?: boolean;
  onDestinationPageInitialization?: OnDestinationPageInitialization;
};

export const useOpenRecord = () => {
  const store = useStore();
  const isMobile = useIsMobile();
  const workspaceSurface = useWorkspaceSurface();

  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRecordShowPage } = useOpenRecordShowPage();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const openRecord = useCallback(
    ({
      objectNameSingular,
      recordId,
      isNewRecord = false,
      shouldResetSidePanelNavigationStack = false,
      onDestinationPageInitialization,
    }: OpenRecordParams) => {
      const objectMetadataItem = store.get(
        objectMetadataItemFamilySelector.selectorFamily({
          objectName: objectNameSingular,
          objectNameType: 'singular',
        }),
      );

      const openRecordIn = resolveOpenRecordIn({
        objectOpenRecordIn:
          objectMetadataItem?.openRecordIn ?? ObjectOpenRecordIn.USER_CHOICE,
        openRecordInPreference: store.get(openRecordInPreferenceState.atom),
        isMobile,
      });

      const isInSidePanel = workspaceSurface.type === 'side-panel';

      if (isInSidePanel || openRecordIn === OpenRecordIn.SIDE_PANEL) {
        openRecordInSidePanel({
          recordId,
          objectNameSingular,
          isNewRecord,
          resetNavigationStack:
            shouldResetSidePanelNavigationStack && !isInSidePanel,
          onDestinationPageInitialization,
        });

        return;
      }

      const labelIdentifierFieldMetadataItem = isDefined(objectMetadataItem)
        ? getLabelIdentifierFieldMetadataItem(objectMetadataItem)
        : undefined;

      if (isNewRecord && isDefined(labelIdentifierFieldMetadataItem)) {
        store.set(newRecordTitleCellToOpenState.atom, {
          recordId,
          fieldName: labelIdentifierFieldMetadataItem.name,
        });
      }

      const isSidePanelAiChat =
        store.get(sidePanelPageInfoSelector.atom).page === SidePanelPages.AskAI;

      if (!isSidePanelAiChat) {
        closeSidePanelMenu();
      }

      openRecordShowPage({
        objectNameSingular,
        recordId,
        openRecordIn,
        onDestinationPageInitialization,
      });
    },
    [
      closeSidePanelMenu,
      isMobile,
      openRecordInSidePanel,
      openRecordShowPage,
      store,
      workspaceSurface.type,
    ],
  );

  return { openRecord };
};
