import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { AiPermissionsPanel } from '@/ai/permissions/components/AiPermissionsPanel';
import { SidePanelCoreAgentReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentReadOnlyBanner';
import { SidePanelCoreAgentRoleLayout } from '@/object-core/agents/components/SidePanelCoreAgentRoleLayout';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';

export const SidePanelCoreAgentPermissionsPage = () => {
  const { t } = useLingui();
  const { agent, role, updateRole, isAgentReadOnly, isReadOnly } =
    useCoreAgentSidePanelRole();

  if (!isDefined(role)) {
    return null;
  }

  return (
    <SidePanelCoreAgentRoleLayout roleId={agent?.roleId}>
      {isReadOnly && (
        <SidePanelCoreAgentReadOnlyBanner
          message={
            isAgentReadOnly
              ? t`This agent comes from an app, so its permissions can't be changed here.`
              : t`This agent shares its role with other members or agents. Change its permissions in Settings > Roles.`
          }
        />
      )}
      <AiPermissionsPanel
        grants={role}
        onChange={(nextRole) => updateRole(() => nextRole)}
        isReadOnly={isReadOnly}
      />
    </SidePanelCoreAgentRoleLayout>
  );
};
