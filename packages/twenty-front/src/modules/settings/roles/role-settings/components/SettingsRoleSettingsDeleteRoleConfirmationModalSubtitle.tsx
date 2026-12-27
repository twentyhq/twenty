import { useSettingsRoleTargets } from '@/settings/roles/hooks/useSettingsRoleTargets';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';

type SettingsRoleSettingsDeleteRoleConfirmationModalSubtitleProps = {
  roleId: string;
};

export const SettingsRoleSettingsDeleteRoleConfirmationModalSubtitle = ({
  roleId,
}: SettingsRoleSettingsDeleteRoleConfirmationModalSubtitleProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const roleTargets = useSettingsRoleTargets(roleId);
  const roleName = settingsDraftRole.label;
  const memberCount = roleTargets.workspaceMembers.length;
  const apiKeyCount = roleTargets.apiKeys.length;
  const agentCount = roleTargets.agents.length;

  const segments: string[] = [];

  if (memberCount > 0) {
    segments.push(
      plural(memberCount, {
        one: `${memberCount} member`,
        other: `${memberCount} members`,
      }),
    );
  }

  if (apiKeyCount > 0) {
    segments.push(
      plural(apiKeyCount, {
        one: `${apiKeyCount} API key`,
        other: `${apiKeyCount} API keys`,
      }),
    );
  }

  if (agentCount > 0) {
    segments.push(
      plural(agentCount, {
        one: `${agentCount} agent`,
        other: `${agentCount} agents`,
      }),
    );
  }

  if (segments.length === 0) {
    return (
      <>{t`Confirm deletion of ${roleName} role? This cannot be undone.`}</>
    );
  }

  const reassignSubject =
    segments.length === 1
      ? segments[0]
      : `${segments.slice(0, -1).join(', ')} ${t`and`} ${segments.at(-1)}`;

  return (
    <>{t`Confirm deletion of ${roleName} role? This cannot be undone. ${reassignSubject} will be reassigned to the default role.`}</>
  );
};
