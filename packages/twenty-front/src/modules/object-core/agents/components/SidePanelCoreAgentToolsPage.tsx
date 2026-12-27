import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { IconTool } from 'twenty-ui/icon';

import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { SidePanelCoreAgentApplicationsSection } from '@/object-core/agents/components/SidePanelCoreAgentApplicationsSection';
import { SidePanelCoreAgentRoleLayout } from '@/object-core/agents/components/SidePanelCoreAgentRoleLayout';
import { SidePanelCoreAgentSearchInput } from '@/object-core/agents/components/SidePanelCoreAgentSearchInput';
import { SidePanelCoreAgentToolsReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentToolsReadOnlyBanner';
import { CORE_AGENT_ALL_APPLICATIONS_ITEM_ID } from '@/object-core/agents/constants/CoreAgentAllApplicationsItemId';
import { useCoreAgentApplications } from '@/object-core/agents/hooks/useCoreAgentApplications';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';
import { getCoreAgentEnabledToolFlags } from '@/object-core/agents/utils/getCoreAgentEnabledToolFlags';
import { getRoleWithCoreAgentToolFlags } from '@/object-core/agents/utils/getRoleWithCoreAgentToolFlags';
import { useTwentyPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyPermissionFlags';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';

export const SidePanelCoreAgentToolsPage = () => {
  const { t } = useLingui();
  const { agent, role, updateRole, isReadOnly } = useCoreAgentSidePanelRole();
  const applications = useCoreAgentApplications(role);
  const toolPermissions = useTwentyPermissionFlags('tool');
  const toolFlagUniversalIdentifiers = toolPermissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const [search, setSearch] = useState('');

  const searchQuery = search.trim();
  const isAllApplicationsShown =
    isNonEmptyArray(applications) && !isNonEmptyString(searchQuery);
  const matchingToolPermissions = filterBySearchQuery({
    items: toolPermissions.filter(
      ({ isRelevantForAgents }) => isRelevantForAgents,
    ),
    searchQuery,
    getSearchableValues: ({ label }) => [label],
  });
  const matchingApplications = filterBySearchQuery({
    items: applications,
    searchQuery,
    getSearchableValues: ({ name, logicFunctions, mcpServers }) => [
      name,
      ...logicFunctions.map(({ label }) => label),
      ...mcpServers.flatMap(({ label, tools }) => [
        label,
        ...tools.map((tool) => tool.label),
      ]),
    ],
  });
  const selectableItemIds = [
    ...matchingToolPermissions.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
    ...(isAllApplicationsShown ? [CORE_AGENT_ALL_APPLICATIONS_ITEM_ID] : []),
    ...matchingApplications.map(({ id }) => id),
  ];

  const enabledToolFlags = getCoreAgentEnabledToolFlags({
    role,
    toolFlagUniversalIdentifiers,
  });

  const toggleToolFlag = ({
    toolFlag,
    isEnabled,
  }: {
    toolFlag: string;
    isEnabled: boolean;
  }) =>
    updateRole((currentRole) => {
      const currentToolFlags = getCoreAgentEnabledToolFlags({
        role: currentRole,
        toolFlagUniversalIdentifiers,
      });

      return getRoleWithCoreAgentToolFlags({
        role: currentRole,
        toolFlagUniversalIdentifiers,
        enabledToolFlagUniversalIdentifiers: isEnabled
          ? [...currentToolFlags, toolFlag]
          : currentToolFlags.filter(
              (currentToolFlag) => currentToolFlag !== toolFlag,
            ),
      });
    });

  return (
    <SidePanelCoreAgentRoleLayout
      roleId={agent?.roleId}
      searchInput={
        <SidePanelCoreAgentSearchInput
          value={search}
          placeholder={t`Search tools`}
          onChange={setSearch}
        />
      }
    >
      <SidePanelList
        selectableItemIds={selectableItemIds}
        noResults={selectableItemIds.length === 0}
        noResultsText={t`No tools match your search`}
      >
        <SidePanelCoreAgentToolsReadOnlyBanner />
        {matchingToolPermissions.length > 0 && (
          <CommandMenuItemSectionGroup heading={t`Tools`} Icon={IconTool}>
            {matchingToolPermissions.map((toolPermission) => {
              const isEnabled = enabledToolFlags.includes(
                toolPermission.universalIdentifier,
              );

              return (
                <SelectableListItem
                  key={toolPermission.universalIdentifier}
                  itemId={toolPermission.universalIdentifier}
                  onEnter={() => {
                    if (!isReadOnly) {
                      toggleToolFlag({
                        toolFlag: toolPermission.universalIdentifier,
                        isEnabled: !isEnabled,
                      });
                    }
                  }}
                >
                  <CommandMenuItemSwitch
                    id={toolPermission.universalIdentifier}
                    LeftIcon={toolPermission.Icon}
                    text={toolPermission.label}
                    checked={isEnabled}
                    onCheckedChange={(isChecked) =>
                      toggleToolFlag({
                        toolFlag: toolPermission.universalIdentifier,
                        isEnabled: isChecked,
                      })
                    }
                    disabled={isReadOnly}
                  />
                </SelectableListItem>
              );
            })}
          </CommandMenuItemSectionGroup>
        )}
        {isNonEmptyArray(matchingApplications) && (
          <SidePanelCoreAgentApplicationsSection
            applications={matchingApplications}
            isAllApplicationsShown={isAllApplicationsShown}
            canAccessAllApplications={role?.canAccessAllApplications ?? false}
            onCanAccessAllApplicationsChange={(canAccessAllApplications) =>
              updateRole((currentRole) => ({
                ...currentRole,
                canAccessAllApplications,
              }))
            }
            isReadOnly={isReadOnly}
          />
        )}
      </SidePanelList>
    </SidePanelCoreAgentRoleLayout>
  );
};
