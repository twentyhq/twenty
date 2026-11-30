import { useIsThirdPartyApplication } from '@/applications/hooks/useIsThirdPartyApplication';
import { CoreWorkflowEditor } from '@/object-core/workflows/components/CoreWorkflowEditor';
import { CoreWorkflowReadOnlyVersionOnScreenContext } from '@/object-core/workflows/contexts/CoreWorkflowReadOnlyVersionOnScreenContext';
import { CoreWorkflowsPermissionGate } from '@/object-core/workflows/components/CoreWorkflowsPermissionGate';
import { CoreObjectIdentifierBar } from '@/object-core/components/CoreObjectIdentifierBar';
import { useRenameCoreWorkflow } from '@/object-core/workflows/hooks/useRenameCoreWorkflow';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreWorkflowShowPageActiveTab } from '@/object-core/workflows/components/CoreWorkflowShowPageActiveTab';
import { CoreWorkflowShowPageTabList } from '@/object-core/workflows/components/CoreWorkflowShowPageTabList';
import { useCanReadWorkflowRuns } from '@/object-core/workflows/hooks/useCanReadWorkflowRuns';
import { useCoreWorkflowRunInsights } from '@/object-core/workflows/hooks/useCoreWorkflowRunInsights';
import { useCoreWorkflowShowPageActiveTab } from '@/object-core/workflows/hooks/useCoreWorkflowShowPageActiveTab';
import { getCoreWorkflowShowPageTabListComponentInstanceId } from '@/object-core/workflows/utils/getCoreWorkflowShowPageTabListComponentInstanceId';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { RecordShowCommandMenu } from '@/command-menu-item/components/RecordShowCommandMenu';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { useCoreWorkflowShowPageResource } from '@/object-core/workflows/hooks/useCoreWorkflowShowPageResource';
import { useListenToCoreWorkflowEvents } from '@/object-core/workflows/hooks/useListenToCoreWorkflowEvents';
import { useCoreWorkflowVersions } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersions';
import { invalidateCoreWorkflowVersions } from '@/object-core/workflows/versions/utils/invalidateCoreWorkflowVersions';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { RecordShowPageResourceEffect } from '@/object-record/record-show/components/RecordShowPageResourceEffect';
import { RecordShowContainerContextStoreTargetedRecordsEffect } from '@/object-record/record-show/components/RecordShowContainerContextStoreTargetedRecordsEffect';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { getWorkflowCurrentVersion } from '@/workflow/utils/getWorkflowCurrentVersion';
import { PageContentSkeletonLoader } from '~/loading/components/PageContentSkeletonLoader';
import { useLingui } from '@lingui/react/macro';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

const StyledUntitled = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const CoreWorkflowShowContent = ({
  coreWorkflowId,
}: {
  coreWorkflowId: string;
}) => {
  const { t } = useLingui();
  const client = useApolloCoreClient();
  const { record, coreWorkflow, loading, error, refetch } =
    useCoreWorkflowShowPageResource({
      coreWorkflowId,
    });
  const isApplicationManaged = useIsThirdPartyApplication(
    coreWorkflow?.applicationId,
  );
  const versions = useCoreWorkflowVersions(coreWorkflowId);
  const { refetchCoreWorkflowVersions } = versions;

  const refetchCoreWorkflowAndVersions = useCallback(() => {
    void refetch();
    void refetchCoreWorkflowVersions();
  }, [refetch, refetchCoreWorkflowVersions]);

  useListenToCoreWorkflowEvents({
    coreWorkflowId,
    refetch: refetchCoreWorkflowAndVersions,
  });

  const [searchParams] = useSearchParams();
  const requestedVersionId = searchParams.get('version');
  const currentVersion = getWorkflowCurrentVersion({
    versions: versions.coreWorkflowVersions,
    lastPublishedVersionId: coreWorkflow?.lastPublishedCoreWorkflowVersionId,
  });
  const selectedVersion = isDefined(requestedVersionId)
    ? versions.coreWorkflowVersions.find(({ id }) => id === requestedVersionId)
    : currentVersion;
  const isReadOnlyVersion =
    isApplicationManaged || isDefined(requestedVersionId);
  const canReadWorkflowRuns = useCanReadWorkflowRuns();
  const runInsights = useCoreWorkflowRunInsights({
    coreWorkflowId,
    shouldSkip: !canReadWorkflowRuns,
  });
  const activeTabId = useCoreWorkflowShowPageActiveTab({
    coreWorkflowId,
    hasRuns: runInsights.hasRuns,
    requestedVersionId,
  });
  const { renameWorkflow } = useRenameCoreWorkflow({
    coreWorkflowId,
    currentName: record?.name,
  });

  const resource = (
    <RecordShowPageResourceEffect
      recordId={coreWorkflowId}
      loading={loading}
      record={isDefined(error) ? undefined : record}
    />
  );

  if (
    (loading && !isDefined(record)) ||
    (versions.loading && versions.coreWorkflowVersions.length === 0) ||
    !isDefined(runInsights.hasRuns)
  ) {
    return (
      <>
        {resource}
        <PageContentSkeletonLoader />
      </>
    );
  }
  if (isDefined(error) || isDefined(versions.error)) {
    return (
      <>
        {resource}
        <WorkspaceRouteUnavailable>
          {t`Could not load this workflow.`}
          <Button
            title={t`Retry`}
            onClick={() => invalidateCoreWorkflowVersions(client)}
          >
            {t`Retry`}
          </Button>
        </WorkspaceRouteUnavailable>
      </>
    );
  }
  if (!isDefined(record)) {
    return (
      <>
        {resource}
        <WorkspaceRouteUnavailable>{t`Workflow not found.`}</WorkspaceRouteUnavailable>
      </>
    );
  }

  return (
    <CommandMenuComponentInstanceContext.Provider
      value={{ instanceId: `core-workflow-${coreWorkflowId}` }}
    >
      {resource}
      <RecordShowContainerContextStoreTargetedRecordsEffect
        recordId={coreWorkflowId}
      />
      <PageTitle title={record.name ?? t`Workflow`} />
      <PageCardLayout
        header={
          <PageCardHeader
            links={[
              {
                children: t`Workflows`,
                href: getAppPath(AppPath.WorkflowIndexPage),
              },
              {
                children: isNonEmptyString(record.name) ? (
                  record.name
                ) : (
                  <StyledUntitled>{t`Untitled`}</StyledUntitled>
                ),
              },
            ]}
            actionButton={
              <>
                <CoreWorkflowReadOnlyVersionOnScreenContext.Provider
                  value={
                    isDefined(requestedVersionId)
                      ? {
                          coreWorkflowId,
                          coreWorkflowVersionId: requestedVersionId,
                        }
                      : undefined
                  }
                >
                  <RecordShowCommandMenu />
                </CoreWorkflowReadOnlyVersionOnScreenContext.Provider>
                <SidePanelToggleButton />
              </>
            }
          />
        }
      >
        <StyledContainer>
          <CoreObjectIdentifierBar
            recordId={coreWorkflowId}
            name={record.name}
            namePlaceholder={t`Untitled`}
            onRename={renameWorkflow}
            isReadOnly={isApplicationManaged}
            tabList={
              <CoreWorkflowShowPageTabList
                activeTabId={activeTabId}
                componentInstanceId={getCoreWorkflowShowPageTabListComponentInstanceId(
                  {
                    coreWorkflowId,
                    requestedVersionId,
                  },
                )}
              />
            }
          />
          <CoreWorkflowShowPageActiveTab
            activeTabId={activeTabId}
            coreWorkflowId={coreWorkflowId}
            coreWorkflowVersions={versions.coreWorkflowVersions}
            runInsights={runInsights.insights}
            isLoadingRunInsights={runInsights.loading}
            hasRunInsightsError={isDefined(runInsights.error)}
            flowTab={
              isDefined(selectedVersion) ? (
                <CoreWorkflowEditor
                  // The editable editor outlives a change of current version, so creating a draft does not remount the canvas
                  key={isReadOnlyVersion ? selectedVersion.id : coreWorkflowId}
                  coreWorkflowId={coreWorkflowId}
                  coreWorkflowVersionId={selectedVersion.id}
                  readonly={isReadOnlyVersion}
                />
              ) : (
                <WorkspaceRouteUnavailable>{t`Workflow version not found.`}</WorkspaceRouteUnavailable>
              )
            }
          />
        </StyledContainer>
      </PageCardLayout>
    </CommandMenuComponentInstanceContext.Provider>
  );
};

export const WorkflowCoreShowPage = () => {
  const { coreWorkflowId } = useParams<{ coreWorkflowId: string }>();
  return (
    <CoreWorkflowsPermissionGate>
      {isDefined(coreWorkflowId) ? (
        <CoreWorkflowShowContent
          key={coreWorkflowId}
          coreWorkflowId={coreWorkflowId}
        />
      ) : (
        <WorkspaceRouteUnavailable />
      )}
    </CoreWorkflowsPermissionGate>
  );
};
