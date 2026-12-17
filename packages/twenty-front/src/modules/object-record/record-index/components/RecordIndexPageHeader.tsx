import { type ReactNode } from 'react';
import { RecordIndexCommandMenu } from '@/command-menu-item/components/RecordIndexCommandMenu';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { RecordIndexPageHeaderTitle } from '@/object-record/record-index/components/RecordIndexPageHeaderTitle';
import { RecordIndexPageHeaderIcon } from '@/object-record/record-index/components/RecordIndexPageHeaderIcon';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { SecondPaneCloseButton } from '@/pane-page/components/SecondPaneCloseButton';
import { SidePanelPageTitleSyncEffect } from '@/side-panel/components/SidePanelPageTitleSyncEffect';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

type RecordIndexPageHeaderProps = {
  title?: string;
  icon?: ReactNode;
  primaryAction?: ReactNode;
};

export const RecordIndexPageHeader = ({
  title,
  icon,
  primaryAction,
}: RecordIndexPageHeaderProps) => {
  const workspaceSurface = useWorkspaceSurface();

  const { findObjectMetadataItemByNamePlural } =
    useFilteredObjectMetadataItems();

  const contextStoreNumberOfSelectedRecords = useAtomComponentStateValue(
    contextStoreNumberOfSelectedRecordsComponentState,
  );

  const { objectNamePlural } = useRecordIndexContextOrThrow();

  const objectMetadataItem =
    findObjectMetadataItemByNamePlural(objectNamePlural);

  const label = title ?? objectMetadataItem?.labelPlural ?? objectNamePlural;

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <>
      <SidePanelPageTitleSyncEffect pageTitle={label} />
      <PageCardHeader
        icon={
          icon ?? (
            <RecordIndexPageHeaderIcon
              objectMetadataItem={objectMetadataItem}
            />
          )
        }
        title={
          <RecordIndexPageHeaderTitle
            label={label}
            numberOfSelectedRecords={contextStoreNumberOfSelectedRecords}
          />
        }
        actionButton={
          isDefined(contextStoreCurrentViewId) ? (
            <>
              {contextStoreNumberOfSelectedRecords === 0 && primaryAction}
              <RecordIndexCommandMenu />
              <SecondPaneCloseButton />
              {!isLayoutCustomizationModeEnabled &&
                workspaceSurface.type === 'main' && <SidePanelToggleButton />}
            </>
          ) : undefined
        }
      />
    </>
  );
};
