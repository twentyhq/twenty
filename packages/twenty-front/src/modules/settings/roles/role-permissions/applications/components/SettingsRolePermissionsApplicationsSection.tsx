import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsRolePermissionsApplicationTableRow } from '@/settings/roles/role-permissions/applications/components/SettingsRolePermissionsApplicationTableRow';
import { getRoleAuthorizableApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleAuthorizableApplications';
import { getRoleWithToggledAuthorizedApplication } from '@/settings/roles/role-permissions/applications/utils/getRoleWithToggledAuthorizedApplication';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledTable = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
`;

const StyledTableRows = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[2]};
`;

type SettingsRolePermissionsApplicationsSectionProps = {
  roleId: string;
  isEditable: boolean;
};

export const SettingsRolePermissionsApplicationsSection = ({
  roleId,
  isEditable,
}: SettingsRolePermissionsApplicationsSectionProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const authorizableApplications =
    getRoleAuthorizableApplications(currentWorkspace);

  return (
    <Section.Root>
      <Section.Header
        title={t`Apps`}
        description={t`Choose which installed apps people with this role can use. Your workspace's own app is always available.`}
      />
      <StyledCardContainer>
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconApps}
            title={t(
              SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label,
            )}
            description={t`Every app, including the ones installed later`}
            checked={settingsDraftRole.canAccessAllApplications}
            disabled={!isEditable}
            onChange={() =>
              setSettingsDraftRole({
                ...settingsDraftRole,
                canAccessAllApplications:
                  !settingsDraftRole.canAccessAllApplications,
              })
            }
          />
        </Card.Root>
      </StyledCardContainer>
      {isNonEmptyArray(authorizableApplications) && (
        <Collapsible.Root open={!settingsDraftRole.canAccessAllApplications}>
          <Collapsible.Panel dimension="height" containAnimation={false}>
            <StyledTable>
              <TableRow gridAutoColumns="1fr 24px">
                <TableHeader>{t`Name`}</TableHeader>
                <TableHeader />
              </TableRow>
              <StyledTableRows>
                {authorizableApplications.map((application) => (
                  <SettingsRolePermissionsApplicationTableRow
                    key={application.id}
                    application={application}
                    isChecked={settingsDraftRole.authorizedApplicationIds.includes(
                      application.id,
                    )}
                    isEditable={isEditable}
                    onToggle={() =>
                      setSettingsDraftRole(
                        getRoleWithToggledAuthorizedApplication({
                          role: settingsDraftRole,
                          applicationId: application.id,
                        }),
                      )
                    }
                  />
                ))}
              </StyledTableRows>
            </StyledTable>
          </Collapsible.Panel>
        </Collapsible.Root>
      )}
    </Section.Root>
  );
};
