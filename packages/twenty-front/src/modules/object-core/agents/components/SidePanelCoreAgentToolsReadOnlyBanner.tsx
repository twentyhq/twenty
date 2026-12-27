import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { SidePanelCoreAgentReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentReadOnlyBanner';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';

export const SidePanelCoreAgentToolsReadOnlyBanner = () => {
  const { t } = useLingui();
  const { role, isAgentReadOnly, isReadOnly } = useCoreAgentSidePanelRole();

  if (!isDefined(role) || !isReadOnly) {
    return null;
  }

  return (
    <SidePanelCoreAgentReadOnlyBanner
      message={
        isAgentReadOnly
          ? t`This agent comes from an app, so its tools can't be changed here.`
          : t`This agent shares its role with other members or agents. Change its tools in Settings > Roles.`
      }
    />
  );
};
