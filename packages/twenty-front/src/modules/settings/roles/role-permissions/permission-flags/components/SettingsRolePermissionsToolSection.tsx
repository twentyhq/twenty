import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsRolePermissionsSettingsTableHeader } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionsSettingsTableHeader';
import { SettingsRolePermissionsSettingsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionsSettingsTableRow';
import { useActionRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useActionRolePermissionFlagConfig';
import { useRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useRolePermissionFlagConfig';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import { IconTool } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledTable = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
`;

const StyledTableRows = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[2]};
`;

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

type SettingsRolePermissionsToolSectionProps = {
  roleId: string;
  isEditable: boolean;
};

export const SettingsRolePermissionsToolSection = ({
  roleId,
  isEditable,
}: SettingsRolePermissionsToolSectionProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const standardToolPermissionsConfig = useActionRolePermissionFlagConfig({
    assignmentCapabilities: {
      canBeAssignedToAgents: settingsDraftRole.canBeAssignedToAgents,
      canBeAssignedToUsers: settingsDraftRole.canBeAssignedToUsers,
      canBeAssignedToApiKeys: settingsDraftRole.canBeAssignedToApiKeys,
    },
  });

  const toolPermissionsConfig = useRolePermissionFlagConfig({
    permissionType: 'tool',
    standardPermissionsConfig: standardToolPermissionsConfig,
  });

  const shouldShowAllAccessToggle = shouldShowAllAccessSwitch({
    role: settingsDraftRole,
    hasAllAccess: settingsDraftRole.canAccessAllTools,
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Logic`}
        description={t(SETTINGS_ROLE_FORM_DEFINITION.logicPermissions.label)}
      />
      {shouldShowAllAccessToggle && (
        <StyledCardContainer>
          <Card.Root>
            <SettingsOptionCardContentSwitch
              Icon={IconTool}
              title={t(
                SETTINGS_ROLE_FORM_DEFINITION.hasAllLogicPermissions.label,
              )}
              description={t`Full access to logic permissions`}
              checked={settingsDraftRole.canAccessAllTools}
              disabled={!isEditable}
              onChange={() => {
                setSettingsDraftRole({
                  ...settingsDraftRole,
                  canAccessAllTools: !settingsDraftRole.canAccessAllTools,
                });
              }}
            />
          </Card.Root>
        </StyledCardContainer>
      )}
      <Collapsible.Root
        open={
          !shouldShowAllAccessToggle || !settingsDraftRole.canAccessAllTools
        }
      >
        <Collapsible.Panel dimension="height" containAnimation={false}>
          <StyledTable>
            <SettingsRolePermissionsSettingsTableHeader
              roleId={roleId}
              settingsPermissionsConfig={toolPermissionsConfig}
              isEditable={isEditable}
            />
            <StyledTableRows>
              {toolPermissionsConfig.map((permission) => (
                <SettingsRolePermissionsSettingsTableRow
                  key={permission.key}
                  roleId={roleId}
                  permission={permission}
                  isEditable={isEditable}
                />
              ))}
            </StyledTableRows>
          </StyledTable>
        </Collapsible.Panel>
      </Collapsible.Root>
    </Section.Root>
  );
};
