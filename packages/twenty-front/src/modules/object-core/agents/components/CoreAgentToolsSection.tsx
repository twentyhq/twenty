import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps, IconEdit, IconSettings, IconTool } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';

import { AppChip } from '@/applications/components/AppChip';
import { CoreAgentSectionList } from '@/object-core/agents/components/CoreAgentSectionList';
import { CoreAgentSectionBody } from '@/object-core/agents/components/CoreAgentSectionBody';
import { CORE_AGENT_ALL_APPLICATIONS_ITEM_ID } from '@/object-core/agents/constants/CoreAgentAllApplicationsItemId';
import { useCoreAgentApplications } from '@/object-core/agents/hooks/useCoreAgentApplications';
import { useCoreAgentRole } from '@/object-core/agents/hooks/useCoreAgentRole';
import { useOpenCoreAgentSidePanelPage } from '@/object-core/agents/hooks/useOpenCoreAgentSidePanelPage';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreAgentSectionListItem } from '@/object-core/agents/types/CoreAgentSectionListItem';
import { getCoreAgentApplicationPermissionsText } from '@/object-core/agents/utils/getCoreAgentApplicationPermissionsText';
import { getCoreAgentApplicationToolsText } from '@/object-core/agents/utils/getCoreAgentApplicationToolsText';
import { getCoreAgentEnabledToolFlags } from '@/object-core/agents/utils/getCoreAgentEnabledToolFlags';
import { getRoleWithCoreAgentToolFlags } from '@/object-core/agents/utils/getRoleWithCoreAgentToolFlags';
import { getRoleWithApplicationToggled } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationToggled';
import { useTwentyPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyPermissionFlags';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';

type CoreAgentToolsSectionProps = {
  agent: Pick<CoreAgent, 'id' | 'roleId'>;
  isReadOnly: boolean;
};

export const CoreAgentToolsSection = ({
  agent,
  isReadOnly,
}: CoreAgentToolsSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { openCoreAgentSidePanelPage } = useOpenCoreAgentSidePanelPage();
  const { role, updateRole, canEditRole } = useCoreAgentRole(agent);
  const applications = useCoreAgentApplications(role);
  const toolPermissions = useTwentyPermissionFlags('tool');
  const settingsPermissions = useTwentyPermissionFlags('settings');
  const toolFlagUniversalIdentifiers = toolPermissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );

  const enabledToolFlags = getCoreAgentEnabledToolFlags({
    role,
    toolFlagUniversalIdentifiers,
  });
  const enabledFlags = role?.permissionFlagUniversalIdentifiers ?? [];
  const canRemoveTool = !isReadOnly && canEditRole;

  const removeTool = (toolFlagUniversalIdentifier: string) =>
    updateRole((currentRole) =>
      getRoleWithCoreAgentToolFlags({
        role: currentRole,
        toolFlagUniversalIdentifiers,
        enabledToolFlagUniversalIdentifiers: getCoreAgentEnabledToolFlags({
          role: currentRole,
          toolFlagUniversalIdentifiers,
        }).filter(
          (enabledToolFlagUniversalIdentifier) =>
            enabledToolFlagUniversalIdentifier !== toolFlagUniversalIdentifier,
        ),
      }),
    );

  const toolItems: CoreAgentSectionListItem[] = toolPermissions
    .filter(
      (toolPermission) =>
        toolPermission.isRelevantForAgents &&
        enabledToolFlags.includes(toolPermission.universalIdentifier),
    )
    .map((toolPermission) => {
      const toolName = toolPermission.label;

      return {
        id: toolPermission.universalIdentifier,
        label: toolName,
        icon: <toolPermission.Icon size={theme.icon.size.md} />,
        remove: canRemoveTool
          ? {
              label: t`Remove ${toolName}`,
              onClick: () => removeTool(toolPermission.universalIdentifier),
            }
          : undefined,
      };
    });

  const settingsPermissionItems: CoreAgentSectionListItem[] =
    role?.canUpdateAllSettings
      ? [
          {
            id: 'all-settings',
            label: t`All settings`,
            description: t`Settings permission`,
            icon: <IconSettings size={theme.icon.size.md} />,
          },
        ]
      : settingsPermissions
          .filter((settingsPermission) =>
            enabledFlags.includes(settingsPermission.universalIdentifier),
          )
          .map((settingsPermission) => ({
            id: settingsPermission.universalIdentifier,
            label: settingsPermission.label,
            description: t`Settings permission`,
            icon: <settingsPermission.Icon size={theme.icon.size.md} />,
          }));

  const canAccessAllApplications = role?.canAccessAllApplications ?? false;

  const allApplicationsItem: CoreAgentSectionListItem = {
    id: CORE_AGENT_ALL_APPLICATIONS_ITEM_ID,
    label: t(SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label),
    description: t`Including apps installed later`,
    icon: <IconApps size={theme.icon.size.md} />,
    remove: canRemoveTool
      ? {
          label: t`Remove access to all apps`,
          onClick: () =>
            updateRole((currentRole) => ({
              ...currentRole,
              canAccessAllApplications: false,
            })),
        }
      : undefined,
  };

  const applicationItems: CoreAgentSectionListItem[] = applications.flatMap(
    (application) => {
      const { canAccessApplication } = application.access;
      const permissionsText =
        getCoreAgentApplicationPermissionsText(application);

      if (
        canAccessApplication === canAccessAllApplications &&
        !isDefined(permissionsText)
      ) {
        return [];
      }

      const applicationName = application.name;

      return [
        {
          id: application.id,
          label: applicationName,
          description: canAccessApplication
            ? (permissionsText ?? getCoreAgentApplicationToolsText(application))
            : t`Can't use`,
          icon: <AppChip applicationId={application.id} size="md" chipOnly />,
          remove:
            canRemoveTool && canAccessApplication
              ? {
                  label: t`Remove ${applicationName}`,
                  onClick: () =>
                    updateRole((currentRole) =>
                      getRoleWithApplicationToggled({
                        role: currentRole,
                        application,
                        canAccessApplication: false,
                      }),
                    ),
                }
              : undefined,
        },
      ];
    },
  );

  return (
    <Section.Root>
      <Section.Header
        title={t`Tools`}
        description={t`What tools can this agent use for its mission`}
      />
      <CoreAgentSectionBody>
        <CoreAgentSectionList
          items={[
            ...toolItems,
            ...(canAccessAllApplications ? [allApplicationsItem] : []),
            ...applicationItems,
            ...settingsPermissionItems,
          ]}
          emptyMessage={t`This agent can't use any tools yet.`}
        />
        {!isReadOnly && (
          <Button
            variant="outline"
            startIcon={<IconEdit />}
            onClick={() =>
              openCoreAgentSidePanelPage({
                agentId: agent.id,
                page: SidePanelPages.AgentCoreTools,
                pageTitle: t`Edit tools`,
                pageIcon: IconTool,
              })
            }
          >{t`Edit tools`}</Button>
        )}
      </CoreAgentSectionBody>
    </Section.Root>
  );
};
