import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconShare, IconUsers } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { CoreWorkflowVisibilitySettingItem } from '@/object-core/workflows/components/CoreWorkflowVisibilitySettingItem';
import { CORE_WORKFLOW_SETTINGS_ITEM_IDS } from '@/object-core/workflows/constants/CoreWorkflowSettingsItemIds';
import { useOpenShareWorkflowSidePanel } from '@/object-core/workflows/hooks/useOpenShareWorkflowSidePanel';
import { useCoreWorkflowVersion } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersion';
import { useCoreWorkflowVersions } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersions';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelInformationBanner } from '@/side-panel/components/SidePanelInformationBanner/SidePanelInformationBanner';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { useSidePanelWorkflowIdOrThrow } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowIdOrThrow';
import { useRunIdentityLabel } from '@/workflow/run-identity/hooks/useRunIdentityLabel';
import { getWorkflowCurrentVersion } from '@/workflow/utils/getWorkflowCurrentVersion';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { GetCoreWorkflowDocument } from '~/generated/graphql';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const SidePanelCoreWorkflowSettingsPage = () => {
  const { t } = useLingui();
  const { getRunIdentityLabel } = useRunIdentityLabel();
  const { openShareWorkflowSidePanel } = useOpenShareWorkflowSidePanel();
  const isMetadataSharingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
  );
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

  if (!isDefined(coreWorkflow)) {
    return null;
  }

  const isManual = coreWorkflowVersion?.trigger?.type === 'MANUAL';
  const canRun = isManual || coreWorkflow.runsAs?.isAvailable === true;

  return (
    <SidePanelList
      selectableItemIds={[CORE_WORKFLOW_SETTINGS_ITEM_IDS.VISIBILITY]}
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
                : (coreWorkflow.runsAs?.name ?? undefined)
            }
            contextualTextPosition="right"
          />
        )}
        {isMetadataSharingEnabled ? (
          <CommandMenuItem
            id={CORE_WORKFLOW_SETTINGS_ITEM_IDS.VISIBILITY}
            Icon={IconShare}
            label={t`Share`}
            description={coreWorkflow.isPrivate ? t`Restricted` : t`Everyone`}
            contextualTextPosition="right"
            onClick={() => openShareWorkflowSidePanel(coreWorkflow.id)}
            hasSubMenu
          />
        ) : (
          <CoreWorkflowVisibilitySettingItem coreWorkflow={coreWorkflow} />
        )}
      </SidePanelGroup>
    </SidePanelList>
  );
};
