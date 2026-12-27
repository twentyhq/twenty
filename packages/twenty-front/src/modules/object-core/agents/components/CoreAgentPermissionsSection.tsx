import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps, IconEdit, IconLock, IconSettings } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';

import { AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID } from '@/ai/permissions/constants/AiPermissionsAllApplicationsItemId';
import { useAiPermissionsApplications } from '@/ai/permissions/hooks/useAiPermissionsApplications';
import { getAiPermissionsApplicationPermissionsText } from '@/ai/permissions/utils/getAiPermissionsApplicationPermissionsText';
import { getAiPermissionsApplicationToolsText } from '@/ai/permissions/utils/getAiPermissionsApplicationToolsText';
import { getGrantedToolFlags } from '@/ai/permissions/utils/getGrantedToolFlags';
import { getGrantsWithToolFlags } from '@/ai/permissions/utils/getGrantsWithToolFlags';
import { AppChip } from '@/applications/components/AppChip';
import { CoreAgentSectionBody } from '@/object-core/agents/components/CoreAgentSectionBody';
import { CoreAgentSectionList } from '@/object-core/agents/components/CoreAgentSectionList';
import { useCoreAgentRole } from '@/object-core/agents/hooks/useCoreAgentRole';
import { useOpenCoreAgentSidePanelPage } from '@/object-core/agents/hooks/useOpenCoreAgentSidePanelPage';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreAgentSectionListItem } from '@/object-core/agents/types/CoreAgentSectionListItem';
import { getCoreAgentObjectRules } from '@/object-core/agents/utils/getCoreAgentObjectRules';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { getRoleWithApplicationToggled } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationToggled';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getObjectOperationsSummary } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsSummary';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { useTwentyPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyPermissionFlags';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type CoreAgentPermissionsSectionProps = {
  agent: Pick<CoreAgent, 'id' | 'roleId'>;
  isReadOnly: boolean;
};

export const CoreAgentPermissionsSection = ({
  agent,
  isReadOnly,
}: CoreAgentPermissionsSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { openCoreAgentSidePanelPage } = useOpenCoreAgentSidePanelPage();
  const { role, updateRole, canEditRole } = useCoreAgentRole(agent);
  const applications = useAiPermissionsApplications(role ?? {});
  const toolPermissions = useTwentyPermissionFlags('tool');
  const settingsPermissions = useTwentyPermissionFlags('settings');
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();

  const canRemove = !isReadOnly && canEditRole;

  const formatOperations = (operations: SettingsRoleObjectPermissionKey[]) =>
    operations.length === 0
      ? t`Can't see`
      : getObjectOperationsSummary({ operations, isAdvanced: false }).label;

  const formatObjectRules = ({
    operations,
    objectUniversalIdentifier,
  }: {
    operations: SettingsRoleObjectPermissionKey[];
    objectUniversalIdentifier: string;
  }) => {
    if (operations.length === 0) {
      return [];
    }

    const { hasRule, unreadableFieldCount, readOnlyFieldCount } =
      getCoreAgentObjectRules({ role, objectUniversalIdentifier });

    return [
      hasRule ? t`Record-level permission` : undefined,
      unreadableFieldCount > 0
        ? plural(unreadableFieldCount, {
            one: `Can't see # field`,
            other: `Can't see # fields`,
          })
        : undefined,
      readOnlyFieldCount > 0 && operations.includes('canUpdateObjectRecords')
        ? plural(readOnlyFieldCount, {
            one: `Can't edit # field`,
            other: `Can't edit # fields`,
          })
        : undefined,
    ].filter(isDefined);
  };

  const allRecordsOperations = isDefined(role)
    ? getObjectOperations({ role })
    : [];

  const allRecordsItems: CoreAgentSectionListItem[] =
    allRecordsOperations.length > 0
      ? [
          {
            id: 'all-records',
            label: t`All records`,
            description: formatOperations(allRecordsOperations),
            icon: <IconLock size={theme.icon.size.md} />,
            remove: canRemove
              ? {
                  label: t`Remove access to all records`,
                  onClick: () =>
                    updateRole((currentRole) => ({
                      ...currentRole,
                      recordsPermissions: getRecordsGrantWithOperations({
                        recordsGrant: currentRole.recordsPermissions,
                        operations: [],
                      }),
                    })),
                }
              : undefined,
          },
        ]
      : [];

  const objectItems: CoreAgentSectionListItem[] = isDefined(role)
    ? objectMetadataItemsThatCanHavePermission.flatMap((objectMetadataItem) => {
        const objectUniversalIdentifier =
          objectMetadataItem.universalIdentifier;
        const operations = getObjectOperations({
          role,
          objectUniversalIdentifier,
          disabledOperations: getObjectDisabledOperations(objectMetadataItem),
        });
        const objectRules = formatObjectRules({
          operations,
          objectUniversalIdentifier,
        });

        if (
          isDeeplyEqual(operations, allRecordsOperations) &&
          objectRules.length === 0
        ) {
          return [];
        }

        const objectLabel = objectMetadataItem.labelPlural;

        return [
          {
            id: objectMetadataItem.id,
            label: objectLabel,
            description: [formatOperations(operations), ...objectRules].join(
              ' · ',
            ),
            icon: (
              <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />
            ),
            remove:
              canRemove && operations.length > 0
                ? {
                    label: t`Remove access to ${objectLabel}`,
                    onClick: () =>
                      updateRole((currentRole) =>
                        getRoleWithObjectOperations({
                          role: currentRole,
                          objectUniversalIdentifier,
                          operations: [],
                        }),
                      ),
                  }
                : undefined,
          },
        ];
      })
    : [];

  const toolFlagUniversalIdentifiers = toolPermissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const grantedToolFlags = getGrantedToolFlags({
    grants: role ?? {},
    toolFlagUniversalIdentifiers,
  });

  const toolItems: CoreAgentSectionListItem[] = toolPermissions
    .filter(
      ({ isRelevantForAgents, universalIdentifier }) =>
        isRelevantForAgents && grantedToolFlags.includes(universalIdentifier),
    )
    .map(({ universalIdentifier, label, Icon }) => ({
      id: universalIdentifier,
      label,
      icon: <Icon size={theme.icon.size.md} />,
      remove: canRemove
        ? {
            label: t`Remove ${label}`,
            onClick: () =>
              updateRole((currentRole) =>
                getGrantsWithToolFlags({
                  grants: currentRole,
                  toolFlagUniversalIdentifiers,
                  grantedToolFlagUniversalIdentifiers: getGrantedToolFlags({
                    grants: currentRole,
                    toolFlagUniversalIdentifiers,
                  }).filter(
                    (grantedToolFlag) =>
                      grantedToolFlag !== universalIdentifier,
                  ),
                }),
              ),
          }
        : undefined,
    }));

  const canAccessAllApplications = role?.canAccessAllApplications ?? false;

  const allApplicationsItems: CoreAgentSectionListItem[] =
    canAccessAllApplications
      ? [
          {
            id: AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID,
            label: t(
              SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label,
            ),
            description: t`Including apps installed later`,
            icon: <IconApps size={theme.icon.size.md} />,
            remove: canRemove
              ? {
                  label: t`Remove access to all apps`,
                  onClick: () =>
                    updateRole((currentRole) => ({
                      ...currentRole,
                      canAccessAllApplications: false,
                    })),
                }
              : undefined,
          },
        ]
      : [];

  const applicationItems: CoreAgentSectionListItem[] = applications.flatMap(
    (application) => {
      const { canAccessApplication } = application.access;
      const permissionsText =
        getAiPermissionsApplicationPermissionsText(application);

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
            ? (permissionsText ??
              getAiPermissionsApplicationToolsText(application))
            : t`Can't use`,
          icon: <AppChip applicationId={application.id} size="md" chipOnly />,
          remove:
            canRemove && canAccessApplication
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
          .filter(({ universalIdentifier }) =>
            role?.permissionFlagUniversalIdentifiers?.includes(
              universalIdentifier,
            ),
          )
          .map(({ universalIdentifier, label, Icon }) => ({
            id: universalIdentifier,
            label,
            description: t`Settings permission`,
            icon: <Icon size={theme.icon.size.md} />,
          }));

  return (
    <Section.Root>
      <Section.Header
        title={t`Permissions`}
        description={t`Records this agent can see and change, and tools it can use`}
      />
      <CoreAgentSectionBody>
        <CoreAgentSectionList
          items={[
            ...allRecordsItems,
            ...objectItems,
            ...toolItems,
            ...allApplicationsItems,
            ...applicationItems,
            ...settingsPermissionItems,
          ]}
          emptyMessage={t`This agent has no permissions yet.`}
        />
        {!isReadOnly && (
          <Button
            variant="outline"
            startIcon={<IconEdit />}
            onClick={() =>
              openCoreAgentSidePanelPage({
                agentId: agent.id,
                page: SidePanelPages.AgentCoreDataAccess,
                pageTitle: t`Edit permissions`,
                pageIcon: IconLock,
              })
            }
          >{t`Edit permissions`}</Button>
        )}
      </CoreAgentSectionBody>
    </Section.Root>
  );
};
