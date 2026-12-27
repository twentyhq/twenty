import { useLingui } from '@lingui/react/macro';
import { type ApplicationAccess } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  IconBrandTypescript,
  IconLock,
  IconSparkles,
  type IconComponent,
} from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { useTheme } from 'twenty-ui/theme';

import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { SidePanelCoreAgentRoleLayout } from '@/object-core/agents/components/SidePanelCoreAgentRoleLayout';
import { SidePanelCoreAgentToolsReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentToolsReadOnlyBanner';
import { useCoreAgentApplications } from '@/object-core/agents/hooks/useCoreAgentApplications';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';
import { coreAgentSidePanelApplicationIdComponentState } from '@/object-core/agents/states/coreAgentSidePanelApplicationIdComponentState';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getRoleWithApplicationToggled } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationToggled';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelCoreAgentApplicationSubPage = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const { agent, role, updateRole, isReadOnly } = useCoreAgentSidePanelRole();
  const coreAgentSidePanelApplicationId = useAtomComponentStateValue(
    coreAgentSidePanelApplicationIdComponentState,
  );
  const application = useCoreAgentApplications(role).find(
    ({ id }) => id === coreAgentSidePanelApplicationId,
  );

  if (!isDefined(role) || !isDefined(application)) {
    return null;
  }

  const { access, permissions, logicFunctions, mcpServers } = application;
  const applicationName = application.name;

  const updateAccess = (accessUpdate: Partial<ApplicationAccess>) =>
    updateRole((currentRole) =>
      getRoleWithApplicationAccess({
        role: currentRole,
        application,
        access: accessUpdate,
      }),
    );

  const switches = [
    {
      id: 'can-access-application',
      text: t`Can use ${applicationName}`,
      LeftComponent: <AppMenuItemIcon applicationId={application.id} />,
      checked: access.canAccessApplication,
      disabled: isReadOnly,
      onChange: (canAccessApplication: boolean) =>
        updateRole((currentRole) =>
          getRoleWithApplicationToggled({
            role: currentRole,
            application,
            canAccessApplication,
          }),
        ),
    },
    ...(isNonEmptyArray(permissions)
      ? [
          {
            id: 'can-access-all-permission-flags',
            text: t`All permissions`,
            description: t`Including ones added later`,
            LeftIcon: IconLock,
            checked: access.canAccessAllPermissionFlags,
            disabled: isReadOnly || !access.canAccessApplication,
            onChange: (canAccessAllPermissionFlags: boolean) =>
              updateAccess({ canAccessAllPermissionFlags }),
          },
        ]
      : []),
    ...permissions.map(({ universalIdentifier, label, Icon }) => ({
      id: universalIdentifier,
      text: label,
      LeftIcon: Icon,
      checked:
        access.canAccessAllPermissionFlags ||
        (role.permissionFlagUniversalIdentifiers?.includes(
          universalIdentifier,
        ) ??
          false),
      disabled:
        isReadOnly ||
        !access.canAccessApplication ||
        access.canAccessAllPermissionFlags,
      onChange: (isGranted: boolean) =>
        updateRole((currentRole) =>
          getRoleWithPermissionFlags({
            role: currentRole,
            changeableUniversalIdentifiers: [universalIdentifier],
            grantedUniversalIdentifiers: isGranted ? [universalIdentifier] : [],
          }),
        ),
    })),
  ];

  const toolGroups: {
    id: string;
    heading: string;
    Icon: IconComponent;
    tools: { id: string; label: string }[];
  }[] = [
    ...(isNonEmptyArray(logicFunctions)
      ? [
          {
            id: 'logic-functions',
            heading: t`Functions`,
            Icon: IconBrandTypescript,
            tools: logicFunctions,
          },
        ]
      : []),
    ...mcpServers.map(({ id, label, tools }) => ({
      id,
      heading: t`${label} · MCP server`,
      Icon: IconSparkles,
      tools: tools.map((tool) => ({ id: tool.name, label: tool.label })),
    })),
  ];

  return (
    <SidePanelCoreAgentRoleLayout roleId={agent?.roleId}>
      <SidePanelList selectableItemIds={switches.map(({ id }) => id)}>
        <SidePanelCoreAgentToolsReadOnlyBanner />
        <CommandMenuItemSectionGroup heading={t`Access`} Icon={IconLock}>
          {switches.map(({ onChange, ...switchProps }) => (
            <SelectableListItem
              key={switchProps.id}
              itemId={switchProps.id}
              onEnter={() => {
                if (!switchProps.disabled) {
                  onChange(!switchProps.checked);
                }
              }}
            >
              <CommandMenuItemSwitch
                // oxlint-disable-next-line react/jsx-props-no-spreading
                {...switchProps}
                onCheckedChange={onChange}
              />
            </SelectableListItem>
          ))}
        </CommandMenuItemSectionGroup>
        {toolGroups.map(({ id, heading, Icon, tools }) => (
          <CommandMenuItemSectionGroup key={id} heading={heading} Icon={Icon}>
            {isNonEmptyArray(tools) ? (
              tools.map((tool) => (
                <ListItem
                  key={tool.id}
                  startIcon={
                    <ListItemIconContainer>
                      <Icon size={theme.icon.size.md} />
                    </ListItemIconContainer>
                  }
                >
                  {tool.label}
                </ListItem>
              ))
            ) : (
              <ListItem disabled>{t`No tools synced yet`}</ListItem>
            )}
          </CommandMenuItemSectionGroup>
        ))}
      </SidePanelList>
    </SidePanelCoreAgentRoleLayout>
  );
};
