import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconTool } from 'twenty-ui/icon';

import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { SidePanelCoreAgentReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentReadOnlyBanner';
import { SidePanelCoreAgentRoleLayout } from '@/object-core/agents/components/SidePanelCoreAgentRoleLayout';
import { SidePanelCoreAgentSearchInput } from '@/object-core/agents/components/SidePanelCoreAgentSearchInput';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';
import { getCoreAgentEnabledToolFlags } from '@/object-core/agents/utils/getCoreAgentEnabledToolFlags';
import { getRoleWithCoreAgentToolFlags } from '@/object-core/agents/utils/getRoleWithCoreAgentToolFlags';
import { useTwentyPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyPermissionFlags';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

export const SidePanelCoreAgentToolsPage = () => {
  const { t } = useLingui();
  const { agent, role, updateRole, isAgentReadOnly, isReadOnly } =
    useCoreAgentSidePanelRole();
  const toolPermissions = useTwentyPermissionFlags('tool');
  const toolFlagUniversalIdentifiers = toolPermissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const [search, setSearch] = useState('');

  const searchTerm = search.trim().toLowerCase();
  const matchingToolPermissions = toolPermissions.filter(
    ({ label, isRelevantForAgents }) =>
      isRelevantForAgents && label.toLowerCase().includes(searchTerm),
  );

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

  const readOnlyMessage = isAgentReadOnly
    ? t`This agent comes from an app, so its tools can't be changed here.`
    : t`This agent shares its role with other members or agents. Change its tools in Settings > Roles.`;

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
        selectableItemIds={matchingToolPermissions.map(
          ({ universalIdentifier }) => universalIdentifier,
        )}
        noResults={matchingToolPermissions.length === 0}
        noResultsText={t`No tools match your search`}
      >
        {isDefined(role) && isReadOnly && (
          <SidePanelCoreAgentReadOnlyBanner message={readOnlyMessage} />
        )}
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
      </SidePanelList>
    </SidePanelCoreAgentRoleLayout>
  );
};
