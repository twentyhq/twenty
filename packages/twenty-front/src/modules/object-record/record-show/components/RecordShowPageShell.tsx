import { type ErrorLike } from '@apollo/client';
import { useContext, type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { TimelineActivityContext } from '@/activities/timeline-activities/contexts/TimelineActivityContext';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { RecordShowCommandMenu } from '@/command-menu-item/components/RecordShowCommandMenu';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { PageLayoutRecordPageRenderer } from '@/object-record/record-show/components/PageLayoutRecordPageRenderer';
import { RecordShowPageResourceEffect } from '@/object-record/record-show/components/RecordShowPageResourceEffect';
import { RecordShowPageSSESubscribeEffect } from '@/object-record/record-show/components/RecordShowPageSSESubscribeEffect';
import { computeRecordShowComponentInstanceId } from '@/object-record/record-show/utils/computeRecordShowComponentInstanceId';
import { type RecordShowPageHeaderTitleMode } from '@/object-record/record-show/types/RecordShowPageHeaderTitleMode';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { RecordShowPageHeader } from '@/object-record/record-show/components/RecordShowPageHeader';
import { RecordShowPageTitle } from '@/object-record/record-show/components/RecordShowPageTitle';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { SplitViewOtherPaneToggle } from '@/object-record/record-split-view/components/SplitViewOtherPaneToggle';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { SplitViewPaneCloseButton } from '@/object-record/record-split-view/components/SplitViewPaneCloseButton';

type RecordShowPageShellProps = {
  objectNameSingular: string;
  objectRecordId: string;
  record: ObjectRecord | undefined;
  loading: boolean;
  error?: ErrorLike;
  headerActions?: ReactNode;
  headerTitle?: ReactNode;
  headerTitlePrefix?: ReactNode;
  headerTitleAccessory?: ReactNode;
  headerTitleMode?: RecordShowPageHeaderTitleMode;
  isRecordIdentifierBarHidden?: boolean;
};

export const RecordShowPageShell = ({
  objectNameSingular,
  objectRecordId,
  record,
  loading,
  error,
  headerActions,
  headerTitle,
  headerTitlePrefix,
  headerTitleAccessory,
  headerTitleMode,
  isRecordIdentifierBarHidden = false,
}: RecordShowPageShellProps) => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const splitViewPane = useContext(SplitViewPaneContext);
  const shouldShowSplitViewHeader = !isInSidePanel && isDefined(splitViewPane);
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const recordShowComponentInstanceId =
    useWorkspaceSurfaceScopedComponentInstanceId(
      computeRecordShowComponentInstanceId(objectRecordId),
    );

  const resourceEffect = (
    <RecordShowPageResourceEffect
      loading={loading}
      record={record}
      recordId={objectRecordId}
    />
  );

  if (!loading && (isDefined(error) || !isDefined(record))) {
    return (
      <>
        {resourceEffect}
        {shouldShowSplitViewHeader ? (
          <PageCardLayout
            header={
              <PageCardHeader
                breadcrumb={<SplitViewOtherPaneToggle />}
                actionButton={<SplitViewPaneCloseButton />}
              />
            }
          >
            <WorkspaceRouteUnavailable />
          </PageCardLayout>
        ) : (
          <WorkspaceRouteUnavailable />
        )}
      </>
    );
  }

  return (
    <RecordComponentInstanceContextsWrapper
      componentInstanceId={recordShowComponentInstanceId}
    >
      <CommandMenuComponentInstanceContext.Provider
        value={{ instanceId: recordShowComponentInstanceId }}
      >
        {resourceEffect}
        <RecordShowPageTitle
          objectNameSingular={objectNameSingular}
          objectRecordId={objectRecordId}
        />
        <PageCardLayout
          header={
            <RecordShowPageHeader
              objectNameSingular={objectNameSingular}
              objectRecordId={objectRecordId}
              title={headerTitle}
              titleMode={headerTitleMode}
              titlePrefix={headerTitlePrefix}
              titleAccessory={headerTitleAccessory}
            >
              {!isInSidePanel && (
                <>
                  <RecordShowCommandMenu />
                  {headerActions}
                  <SplitViewPaneCloseButton />
                  {!isLayoutCustomizationModeEnabled && (
                    <SidePanelToggleButton />
                  )}
                </>
              )}
            </RecordShowPageHeader>
          }
        >
          <TimelineActivityContext.Provider
            value={{
              recordId: objectRecordId,
            }}
          >
            <PageLayoutRecordPageRenderer
              targetRecordIdentifier={{
                id: objectRecordId,
                targetObjectNameSingular: objectNameSingular,
              }}
              isRecordIdentifierBarHidden={isRecordIdentifierBarHidden}
            />
            <RecordShowPageSSESubscribeEffect
              objectNameSingular={objectNameSingular}
              recordId={objectRecordId}
            />
          </TimelineActivityContext.Provider>
        </PageCardLayout>
      </CommandMenuComponentInstanceContext.Provider>
    </RecordComponentInstanceContextsWrapper>
  );
};
