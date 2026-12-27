import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { type RolePermissionGrants } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconLock, IconSettings, IconTool } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { useTheme } from 'twenty-ui/theme';

import { AiPermissionsApplicationAccess } from '@/ai/permissions/components/AiPermissionsApplicationAccess';
import { AiPermissionsApplicationsSection } from '@/ai/permissions/components/AiPermissionsApplicationsSection';
import { AiPermissionsRecordAccessSection } from '@/ai/permissions/components/AiPermissionsRecordAccessSection';
import { AiPermissionsSearchInput } from '@/ai/permissions/components/AiPermissionsSearchInput';
import { AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID } from '@/ai/permissions/constants/AiPermissionsAllApplicationsItemId';
import { useAiPermissionsApplications } from '@/ai/permissions/hooks/useAiPermissionsApplications';
import { getAiPermissionsRecordAccessItemId } from '@/ai/permissions/utils/getAiPermissionsRecordAccessItemId';
import { getGrantedToolFlags } from '@/ai/permissions/utils/getGrantedToolFlags';
import { getGrantsWithToolFlags } from '@/ai/permissions/utils/getGrantsWithToolFlags';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { useTwentyPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyPermissionFlags';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SidePanelSubPageNavigationHeader } from '@/side-panel/pages/common/components/SidePanelSubPageNavigationHeader';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';

const StyledContainer = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;

const StyledListContainer = styled.div`
  flex: 1;
  min-height: 0;
`;

type AiPermissionsPanelProps<TGrants extends RolePermissionGrants> = {
  grants: TGrants;
  onChange: (grants: TGrants) => void;
  isReadOnly: boolean;
};

export const AiPermissionsPanel = <TGrants extends RolePermissionGrants>({
  grants,
  onChange,
  isReadOnly,
}: AiPermissionsPanelProps<TGrants>) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [openedApplicationId, setOpenedApplicationId] = useState<string | null>(
    null,
  );

  const applications = useAiPermissionsApplications(grants);
  const toolPermissions = useTwentyPermissionFlags('tool');
  const settingsPermissions = useTwentyPermissionFlags('settings');
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();

  const openedApplication = applications.find(
    ({ id }) => id === openedApplicationId,
  );

  if (isDefined(openedApplication)) {
    return (
      <StyledContainer>
        <SidePanelSubPageNavigationHeader
          title={openedApplication.name}
          onBackClick={() => setOpenedApplicationId(null)}
        />
        <StyledListContainer>
          <AiPermissionsApplicationAccess
            application={openedApplication}
            grants={grants}
            isReadOnly={isReadOnly}
            onChange={onChange}
          />
        </StyledListContainer>
      </StyledContainer>
    );
  }

  const toolFlagUniversalIdentifiers = toolPermissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const grantedToolFlags = getGrantedToolFlags({
    grants,
    toolFlagUniversalIdentifiers,
  });
  const canAccessAllApplications = grants.canAccessAllApplications ?? false;

  const toggleToolFlag = (toolFlagUniversalIdentifier: string) =>
    onChange(
      getGrantsWithToolFlags({
        grants,
        toolFlagUniversalIdentifiers,
        grantedToolFlagUniversalIdentifiers: grantedToolFlags.includes(
          toolFlagUniversalIdentifier,
        )
          ? grantedToolFlags.filter(
              (grantedToolFlag) =>
                grantedToolFlag !== toolFlagUniversalIdentifier,
            )
          : [...grantedToolFlags, toolFlagUniversalIdentifier],
      }),
    );

  const searchQuery = search.trim();
  const isSearching = isNonEmptyString(searchQuery);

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
  const matchingObjectMetadataItems = filterBySearchQuery({
    items: objectMetadataItemsThatCanHavePermission,
    searchQuery,
    getSearchableValues: ({ labelSingular, labelPlural }) => [
      labelSingular,
      labelPlural,
    ],
  });
  // settings permissions are granted in Settings > Roles, so they are only listed here
  const grantedSettingsPermissions = isSearching
    ? []
    : grants.canUpdateAllSettings === true
      ? [{ id: 'all-settings', label: t`All settings`, Icon: IconSettings }]
      : settingsPermissions
          .filter(({ universalIdentifier }) =>
            grants.permissionFlagUniversalIdentifiers?.includes(
              universalIdentifier,
            ),
          )
          .map(({ universalIdentifier, label, Icon }) => ({
            id: universalIdentifier,
            label,
            Icon,
          }));

  const isAllApplicationsShown = isNonEmptyArray(applications) && !isSearching;

  const selectableItemIds = [
    ...matchingToolPermissions.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
    ...(isAllApplicationsShown
      ? [AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID]
      : []),
    ...matchingApplications.map(({ id }) => id),
    ...[
      ...(isSearching ? [] : [undefined]),
      ...matchingObjectMetadataItems.map(({ id }) => id),
    ].flatMap((objectMetadataId) =>
      SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) =>
        getAiPermissionsRecordAccessItemId({ objectMetadataId, operation }),
      ),
    ),
  ];

  return (
    <StyledContainer>
      <AiPermissionsSearchInput
        value={search}
        placeholder={t`Search permissions`}
        onChange={setSearch}
      />
      <StyledListContainer>
        <SidePanelList
          selectableItemIds={selectableItemIds}
          noResults={selectableItemIds.length === 0}
          noResultsText={t`No permissions match your search`}
        >
          {isNonEmptyArray(matchingToolPermissions) && (
            <CommandMenuItemSectionGroup heading={t`Tools`} Icon={IconTool}>
              {matchingToolPermissions.map(
                ({ universalIdentifier, label, Icon }) => (
                  <SelectableListItem
                    key={universalIdentifier}
                    itemId={universalIdentifier}
                    onEnter={() => {
                      if (!isReadOnly) {
                        toggleToolFlag(universalIdentifier);
                      }
                    }}
                  >
                    <CommandMenuItemSwitch
                      id={universalIdentifier}
                      LeftIcon={Icon}
                      text={label}
                      checked={grantedToolFlags.includes(universalIdentifier)}
                      onCheckedChange={() =>
                        toggleToolFlag(universalIdentifier)
                      }
                      disabled={isReadOnly}
                    />
                  </SelectableListItem>
                ),
              )}
            </CommandMenuItemSectionGroup>
          )}
          {isNonEmptyArray(matchingApplications) && (
            <AiPermissionsApplicationsSection
              applications={matchingApplications}
              isAllApplicationsShown={isAllApplicationsShown}
              canAccessAllApplications={canAccessAllApplications}
              isReadOnly={isReadOnly}
              onAllApplicationsToggle={() =>
                onChange({
                  ...grants,
                  canAccessAllApplications: !canAccessAllApplications,
                })
              }
              onApplicationOpen={setOpenedApplicationId}
            />
          )}
          {isNonEmptyArray(grantedSettingsPermissions) && (
            <CommandMenuItemSectionGroup
              heading={t`Settings`}
              Icon={IconSettings}
            >
              {grantedSettingsPermissions.map(({ id, label, Icon }) => (
                <ListItem
                  key={id}
                  startIcon={
                    <ListItemIconContainer>
                      <Icon size={theme.icon.size.md} />
                    </ListItemIconContainer>
                  }
                >
                  {label}
                </ListItem>
              ))}
            </CommandMenuItemSectionGroup>
          )}
          {!isSearching && (
            <AiPermissionsRecordAccessSection
              heading={t`All records`}
              Icon={IconLock}
              grants={grants}
              isReadOnly={isReadOnly}
              onOperationsChange={(operations) =>
                onChange({
                  ...grants,
                  recordsPermissions: getRecordsGrantWithOperations({
                    recordsGrant: grants.recordsPermissions ?? {},
                    operations,
                  }),
                })
              }
            />
          )}
          {matchingObjectMetadataItems.map((objectMetadataItem) => (
            <AiPermissionsRecordAccessSection
              key={objectMetadataItem.id}
              heading={objectMetadataItem.labelPlural}
              objectMetadataItem={objectMetadataItem}
              grants={grants}
              isReadOnly={isReadOnly}
              onOperationsChange={(operations) =>
                onChange(
                  getRoleWithObjectOperations({
                    role: grants,
                    objectUniversalIdentifier:
                      objectMetadataItem.universalIdentifier,
                    operations,
                  }),
                )
              }
            />
          ))}
        </SidePanelList>
      </StyledListContainer>
    </StyledContainer>
  );
};
