import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { ALL_OBJECTS_SELECT_WIDTH } from '@/settings/roles/role-permissions/object-overrides/constants/AllObjectsSelectWidth';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

type SettingsOAuthClientAccessTabProps = {
  applicationName: string;
  operations: SettingsRoleObjectPermissionKey[];
  onOperationsChange: (operations: SettingsRoleObjectPermissionKey[]) => void;
};

export const SettingsOAuthClientAccessTab = ({
  applicationName,
  operations,
  onOperationsChange,
}: SettingsOAuthClientAccessTabProps) => {
  const { t } = useLingui();

  return (
    <Section.Root>
      <Section.Header
        title={t`Records`}
        description={t`What ${applicationName} can do with records. Limiting it also blocks the settings that could get around the limit: workflows, agents, apps, members, security, API keys and webhooks. Other settings and tools, such as sending emails, are not limited.`}
      />
      <StyledSettingsSelectGroup controlWidth={ALL_OBJECTS_SELECT_WIDTH}>
        <Card.Root>
          <SettingsOptionCardContentSelect
            Icon={IconDatabase}
            title={t(SETTINGS_ROLE_FORM_DEFINITION.recordPermissions.label)}
            description={t`Within each member's own role`}
          >
            <SettingsRolePermissionsObjectOperationsSelect
              dropdownId="settings-oauth-client-all-objects-actions"
              selectedOperations={operations}
              onChange={onOperationsChange}
            />
          </SettingsOptionCardContentSelect>
        </Card.Root>
      </StyledSettingsSelectGroup>
    </Section.Root>
  );
};
