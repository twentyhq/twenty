import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { METADATA_SHARE_ACCESS_LEVELS } from '@/metadata-sharing/constants/MetadataShareAccessLevels';
import { useMetadataSharing } from '@/metadata-sharing/hooks/useMetadataSharing';
import { useCoreAgentSidePanelAgent } from '@/object-core/agents/hooks/useCoreAgentSidePanelAgent';
import { useSetCoreAgentPrivate } from '@/object-core/agents/hooks/useSetCoreAgentPrivate';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import { ShareableMetadataName } from '~/generated-metadata/graphql';

type SidePanelShareAgentPageContentProps = {
  agent: Pick<CoreAgent, 'id' | 'isPrivate' | 'callerPermissions'>;
};

const SidePanelShareAgentPageContent = ({
  agent: { id, isPrivate, callerPermissions },
}: SidePanelShareAgentPageContentProps) => {
  const { t } = useLingui();
  const { setPrivate, isSaving } = useSetCoreAgentPrivate(id);
  const metadataSharing = useMetadataSharing({
    metadata: { metadataName: ShareableMetadataName.AGENT, metadataId: id },
    isPrivate,
    canManageSharing: callerPermissions.canShare,
  });

  return (
    <SidePanelShareRecordContent
      recordUrl={
        new URL(
          getAppPath(AppPath.AgentShowPage, { agentId: id }),
          window.location.origin,
        ).href
      }
      objectLabelPlural={t`Agents`}
      description={t`People you add get this agent even if their role can't access Agents.`}
      readOnlyDescription={t`Only the person who created this agent can change who has access.`}
      accessLevels={METADATA_SHARE_ACCESS_LEVELS}
      sharingState={{
        ...metadataSharing,
        saving: metadataSharing.saving || isSaving,
        setPrivate,
      }}
    />
  );
};

export const SidePanelShareAgentPage = () => {
  const { agent } = useCoreAgentSidePanelAgent();

  return isDefined(agent) ? (
    <SidePanelShareAgentPageContent key={agent.id} agent={agent} />
  ) : null;
};
