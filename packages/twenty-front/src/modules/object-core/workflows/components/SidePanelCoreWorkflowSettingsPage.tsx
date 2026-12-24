import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconUsers } from 'twenty-ui/icon';

import { useIsThirdPartyApplication } from '@/applications/hooks/useIsThirdPartyApplication';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { CoreWorkflowVisibilitySettingItem } from '@/object-core/workflows/components/CoreWorkflowVisibilitySettingItem';
import { CORE_WORKFLOW_SETTINGS_ITEM_IDS } from '@/object-core/workflows/constants/CoreWorkflowSettingsItemIds';
import { useCoreWorkflowVersion } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersion';
import { useCoreWorkflowVersions } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersions';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelInformationBanner } from '@/side-panel/components/SidePanelInformationBanner/SidePanelInformationBanner';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { useSidePanelWorkflowIdOrThrow } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowIdOrThrow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { RunWorkflowAsMeSettingItem } from '@/workflow/run-identity/components/RunWorkflowAsMeSettingItem';
import { useRunIdentityLabel } from '@/workflow/run-identity/hooks/useRunIdentityLabel';
import { getWorkflowCurrentVersion } from '@/workflow/utils/getWorkflowCurrentVersion';
import { GetCoreWorkflowDocument } from '~/generated/graphql';

export const SidePanelCoreWorkflowSettingsPage = () => {
  const { t } = useLingui();
  const { getRunIdentityLabel } = useRunIdentityLabel();
  const coreWorkflowId = useSidePanelWorkflowIdOrThrow();
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: useApolloCoreClient(),
    variables: { coreWorkflowId },
  });
  const coreWorkflow = data?.coreWorkflow;
  const { coreWorkflowVersions } = useCoreWorkflowVersions(coreWorkflowId);
  const { coreWorkflowVersion } = useCoreWorkflowVersion(
    getWorkflowCurrentVersion({
      versions: coreWorkflowVersions,
      lastPublishedVersionId: coreWorkflow?.lastPublishedCoreWorkflowVersionId,
    })?.id,
  );

  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const isApplicationManaged = useIsThirdPartyApplication(
    coreWorkflow?.applicationId,
  );

  if (!isDefined(coreWorkflow)) {
    return null;
  }

  const isManual = coreWorkflowVersion?.trigger?.type === 'MANUAL';
  const canRun = isManual || coreWorkflow.runsAs?.isAvailable === true;
  const canRunAsMe =
    !isApplicationManaged &&
    isDefined(coreWorkflowVersion?.trigger) &&
    !isManual &&
    coreWorkflow.runsAs?.workspaceMemberId !== currentWorkspaceMember?.id;

  return (
    <SidePanelList
      selectableItemIds={[
        ...(canRunAsMe ? [CORE_WORKFLOW_SETTINGS_ITEM_IDS.RUN_AS_ME] : []),
        CORE_WORKFLOW_SETTINGS_ITEM_IDS.VISIBILITY,
      ]}
    >
      <SidePanelGroup heading={t`Permissions`}>
        {isDefined(coreWorkflowVersion) && !canRun && (
          <SidePanelInformationBanner
            message={getRunIdentityLabel(coreWorkflow.runsAs)}
            variant="warning"
          />
        )}
        {isDefined(coreWorkflowVersion) && (
          <CommandMenuItem
            id={CORE_WORKFLOW_SETTINGS_ITEM_IDS.RUNS_AS}
            Icon={IconUsers}
            label={t`Runs as`}
            description={
              isManual
                ? t`Person who starts it`
                : (coreWorkflow.runsAs?.name ?? t`Nobody`)
            }
            contextualTextPosition="right"
          />
        )}
        {canRunAsMe && (
          <RunWorkflowAsMeSettingItem coreWorkflowId={coreWorkflowId} />
        )}
        <CoreWorkflowVisibilitySettingItem coreWorkflow={coreWorkflow} />
      </SidePanelGroup>
    </SidePanelList>
  );
};
