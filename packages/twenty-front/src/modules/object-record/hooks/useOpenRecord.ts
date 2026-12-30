import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { getRecordOpeningDestination } from '@/object-record/utils/getRecordOpeningDestination';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { openRecordInPreferenceState } from '@/workspace-member/states/openRecordInPreferenceState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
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
        objectOpenRecordIn: objectMetadataItem?.openRecordIn,
        openRecordInPreference: store.get(openRecordInPreferenceState.atom),
        isMobile,
      });

      const destination = getRecordOpeningDestination({
        openRecordIn,
        isInSidePanel: workspaceSurface.type === 'side-panel',
        shouldResetSidePanelNavigationStack,
        currentSidePanelPage: store.get(sidePanelPageInfoSelector.atom).page,
      });

      if (destination.type === 'side-panel') {
        openRecordInSidePanel({
          recordId,
          objectNameSingular,
          isNewRecord,
          resetNavigationStack: destination.shouldResetNavigationStack,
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

      if (destination.shouldCloseSidePanel) {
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
