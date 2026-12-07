import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DROPDOWN_OFFSET_Y } from '@/ui/layout/dropdown/constants/DropdownOffsetY';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { SETTINGS_MEMBERS_SECTION_IDS } from '@/settings/members/constants/SettingsMembersSectionIds';
import { SETTINGS_MEMBERS_TABS } from '@/settings/members/constants/SettingsMembersTabs';
import { SettingsRolesQueryEffect } from '@/settings/roles/components/SettingsRolesQueryEffect';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSettingsAllRoles } from '@/settings/roles/hooks/useSettingsAllRoles';
import { buildRoleMaps } from '@/settings/roles/role-assignment/utils/buildRoleMaps';
import { Table } from '@/ui/layout/table/components/Table';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { Trans, useLingui } from '@lingui/react/macro';
import { useMemo, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import {
  AppPath,
  StandardObjectNameSingular,
  SettingsPath,
} from 'twenty-shared/types';
import {
  generateILikeFiltersForCompositeFields,
  isDefined,
} from 'twenty-shared/utils';
import { SearchInput } from 'twenty-ui/components/input';
import { Section } from 'twenty-ui/components/layout';
import { SettingsRow } from 'twenty-ui/components/settings';
import { useIcons } from 'twenty-ui/icon/provider';
import { SettingsSearchFilterTrigger } from '@/settings/components/SettingsSearchFilterTrigger';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconArrowUpRight,
  IconChevronRight,
  IconHierarchy,
  IconListDetails,
} from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Button } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useDebounce } from 'use-debounce';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { normalizeSearchText } from 'twenty-ui/utilities';

const StyledTableContainer = styled.div<{ hasMoreRows?: boolean }>`
  > div {
    border-bottom: ${({ hasMoreRows }) =>
      hasMoreRows
        ? 'none'
        : `1px solid ${themeCssVariables.border.color.light}`};
  }
`;

const StyledIconWrapper = styled.div`
  align-items: center;
  display: flex;
  margin-right: ${themeCssVariables.spacing[2]};
`;

const StyledTextContainerWithEllipsis = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledSearchContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledTableRows = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[2]};
`;

const StyledChevronWrapper = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  justify-content: flex-end;
  width: 100%;
`;

const MANAGE_MEMBERS_SECTION =
  SETTINGS_MEMBERS_PAGE.tabs[SETTINGS_MEMBERS_TABS.TABS_IDS.TEAM].sections[
    SETTINGS_MEMBERS_SECTION_IDS.MANAGE_MEMBERS
  ];

export const SettingsWorkspaceMembersTeamTab = () => {
  const theme = useTheme();
  const { t } = useLingui();
  const navigateApp = useNavigateApp();
  const navigateSettings = useNavigateSettings();
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const canReadRoles = useHasPermissionFlag(PermissionFlagType.ROLES);
  const roles = useSettingsAllRoles();
  const memberRoleMap = buildRoleMaps(roles).member;
  const { getIcon } = useIcons();

  const [debouncedSearchFilter] = useDebounce(searchFilter, 300);

  const normalizedDebouncedSearchFilter = normalizeSearchText(
    debouncedSearchFilter,
  ).trim();
  const debouncedSearchTerms = normalizedDebouncedSearchFilter.split(/\s+/);

  // A string key, since useSettingsAllRoles returns a new array every render.
  const memberIdsWithMatchingRoleKey =
    canReadRoles && isNonEmptyString(normalizedDebouncedSearchFilter)
      ? roles
          .filter((role) =>
            debouncedSearchTerms.some((term) =>
              normalizeSearchText(role.label).includes(term),
            ),
          )
          .flatMap((role) => role.workspaceMembers.map((member) => member.id))
          .join(',')
      : '';

  const searchServerFilter = useMemo(() => {
    if (!isNonEmptyString(normalizedDebouncedSearchFilter)) {
      return undefined;
    }

    const nameFilters = generateILikeFiltersForCompositeFields(
      normalizedDebouncedSearchFilter,
      'name',
      ['firstName', 'lastName'],
    );

    const memberIdsWithMatchingRole = isNonEmptyString(
      memberIdsWithMatchingRoleKey,
    )
      ? memberIdsWithMatchingRoleKey.split(',')
      : [];

    return {
      or: [
        ...nameFilters,
        { userEmail: { ilike: `%${normalizedDebouncedSearchFilter}%` } },
        ...(memberIdsWithMatchingRole.length > 0
          ? [{ id: { in: memberIdsWithMatchingRole } }]
          : []),
      ],
    };
  }, [normalizedDebouncedSearchFilter, memberIdsWithMatchingRoleKey]);

  const {
    records: workspaceMembers,
    fetchMoreRecords,
    hasNextPage,
    loading,
  } = useFindManyRecords<WorkspaceMember>({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    filter: searchServerFilter,
  });

  const handleSearchChange = (text: string) => {
    setSearchFilter(text);
  };

  const { ref: fetchMoreRef } = useInView({
    onChange: async (inView) => {
      if (inView && hasNextPage && !loading && !isFetchingMore) {
        setIsFetchingMore(true);
        await fetchMoreRecords();
        setIsFetchingMore(false);
      }
    },
    delay: 100,
    rootMargin: '1000px',
    threshold: 0,
  });

  const [hiddenRoleIds, setHiddenRoleIds] = useState<string[]>([]);

  const toggleRoleVisibility = (roleId: string) => {
    setHiddenRoleIds((currentHiddenRoleIds) =>
      currentHiddenRoleIds.includes(roleId)
        ? currentHiddenRoleIds.filter((hiddenRoleId) => hiddenRoleId !== roleId)
        : [...currentHiddenRoleIds, roleId],
    );
  };

  const searchedWorkspaceMembers = useMemo(() => {
    if (!searchFilter.trim()) {
      return workspaceMembers;
    }

    const normalizedSearchTerm = normalizeSearchText(searchFilter);
    const searchTerms = normalizedSearchTerm.split(/\s+/);

    return workspaceMembers.filter((member) => {
      const firstName = normalizeSearchText(member.name.firstName);
      const lastName = normalizeSearchText(member.name.lastName);
      const email = normalizeSearchText(member.userEmail);
      const fullName = `${firstName} ${lastName}`.trim();
      const roleLabel = canReadRoles
        ? normalizeSearchText(memberRoleMap.get(member.id)?.label ?? '')
        : '';

      return searchTerms.every(
        (term) =>
          firstName.includes(term) ||
          lastName.includes(term) ||
          fullName.includes(term) ||
          email.includes(term) ||
          roleLabel.includes(term),
      );
    });
  }, [workspaceMembers, searchFilter, canReadRoles, memberRoleMap]);

  const optimizedWorkspaceMembers =
    canReadRoles && hiddenRoleIds.length > 0
      ? searchedWorkspaceMembers.filter((member) => {
          const roleId = memberRoleMap.get(member.id)?.id;

          return !isDefined(roleId) || !hiddenRoleIds.includes(roleId);
        })
      : searchedWorkspaceMembers;

  const gridAutoColumns = canReadRoles ? '2fr 2fr 1fr 40px' : '150px 1fr 40px';
  const mobileGridAutoColumns = canReadRoles
    ? '2fr 2fr 1fr 32px'
    : '100px 1fr 32px';

  return (
    <SettingsSectionAnchor
      sectionId={SETTINGS_MEMBERS_SECTION_IDS.MANAGE_MEMBERS}
    >
      {canReadRoles && <SettingsRolesQueryEffect />}
      <Section.Root>
        <Section.Header
          title={t(MANAGE_MEMBERS_SECTION.label)}
          description={t`Manage the members of your workspace here`}
        />
        <StyledSearchContainer>
          <SearchInput
            value={searchFilter}
            onValueChange={handleSearchChange}
            placeholder={
              canReadRoles
                ? t`Search by name, email or role...`
                : t`Search a team member...`
            }
            actions={
              canReadRoles ? (
                <DropdownRoot
                  dropdownId="workspace-members-role-filter-dropdown"
                  type="panel"
                >
                  <SettingsSearchFilterTrigger />
                  <DropdownContent
                    side="bottom"
                    align="end"
                    sideOffset={8}
                    alignOffset={0}
                  >
                    <Dropdown.Section>
                      {roles
                        .filter((role) => role.canBeAssignedToUsers)
                        .map((role) => {
                          const RoleIcon = getIcon(role.icon ?? 'IconUser');

                          return (
                            <SettingsRow
                              key={role.id}
                              startElement={<RoleIcon />}
                              onCheckedChange={() =>
                                toggleRoleVisibility(role.id)
                              }
                              checked={!hiddenRoleIds.includes(role.id)}
                            >
                              {role.label}
                            </SettingsRow>
                          );
                        })}
                    </Dropdown.Section>
                  </DropdownContent>
                </DropdownRoot>
              ) : undefined
            }
          />
          <DropdownRoot
            type="menu"
            dropdownId="workspace-members-open-dropdown"
          >
            <Dropdown.Trigger
              render={
                <Button
                  startIcon={<IconArrowUpRight />}
                  size="md"
                  variant="outline"
                >{t`Open`}</Button>
              }
            />
            <DropdownContent align="end" sideOffset={DROPDOWN_OFFSET_Y}>
              <Dropdown.Section>
                <Dropdown.ActionItem
                  startIcon={<IconListDetails />}
                  onClick={() => {
                    navigateApp(AppPath.RecordIndexPage, {
                      objectNamePlural: 'workspaceMembers',
                    });
                  }}
                >{t`See records`}</Dropdown.ActionItem>
                <Dropdown.ActionItem
                  startIcon={<IconHierarchy />}
                  onClick={() => {
                    navigateSettings(SettingsPath.ObjectDetail, {
                      objectNamePlural: 'workspaceMembers',
                    });
                  }}
                >{t`See data model settings`}</Dropdown.ActionItem>
              </Dropdown.Section>
            </DropdownContent>
          </DropdownRoot>
        </StyledSearchContainer>
        <StyledTableContainer hasMoreRows={hasNextPage}>
          <Table>
            <TableRow
              gridAutoColumns={gridAutoColumns}
              mobileGridAutoColumns={mobileGridAutoColumns}
            >
              <TableHeader>
                <Trans>Name</Trans>
              </TableHeader>
              <TableHeader>
                <Trans>Email</Trans>
              </TableHeader>
              {canReadRoles && (
                <TableHeader>
                  <Trans>Role</Trans>
                </TableHeader>
              )}
              <TableHeader align="right"></TableHeader>
            </TableRow>
            <StyledTableRows>
              {optimizedWorkspaceMembers.length > 0 ? (
                optimizedWorkspaceMembers.map((workspaceMember) => (
                  <TableRow
                    gridAutoColumns={gridAutoColumns}
                    mobileGridAutoColumns={mobileGridAutoColumns}
                    key={workspaceMember.id}
                    cursor="pointer"
                    onClick={() => {
                      if (currentWorkspaceMember?.id === workspaceMember.id) {
                        return;
                      }
                      navigateSettings(SettingsPath.WorkspaceMemberPage, {
                        workspaceMemberId: workspaceMember.id,
                      });
                    }}
                  >
                    <TableCell color={themeCssVariables.font.color.primary}>
                      <StyledIconWrapper>
                        <Avatar
                          src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
                          colorSeed={workspaceMember.id}
                          name={workspaceMember.name.firstName ?? ''}
                          shape="circle"
                          size="sm"
                        />
                      </StyledIconWrapper>
                      <Tooltip
                        content={`${workspaceMember.name.firstName} ${workspaceMember.name.lastName}`}
                        side="top"
                        positionMethod="fixed"
                        delay={TooltipDelay.shortDelay}
                      >
                        <StyledTextContainerWithEllipsis
                          id={`hover-text-${workspaceMember.id}`}
                        >
                          {workspaceMember.name.firstName +
                            ' ' +
                            workspaceMember.name.lastName}
                        </StyledTextContainerWithEllipsis>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <StyledTextContainerWithEllipsis>
                        {workspaceMember.userEmail}
                      </StyledTextContainerWithEllipsis>
                    </TableCell>
                    {canReadRoles && (
                      <TableCell minWidth="0" overflow="hidden">
                        <StyledTextContainerWithEllipsis>
                          {memberRoleMap.get(workspaceMember.id)?.label}
                        </StyledTextContainerWithEllipsis>
                      </TableCell>
                    )}
                    <TableCell align="right">
                      <StyledChevronWrapper>
                        {currentWorkspaceMember?.id !== workspaceMember.id && (
                          <IconChevronRight size={theme.icon.size.sm} />
                        )}
                      </StyledChevronWrapper>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableCell color={themeCssVariables.font.color.tertiary}>
                  {!searchFilter
                    ? t`No members`
                    : t`No members match your search`}
                </TableCell>
              )}
            </StyledTableRows>
            {hasNextPage && (
              <TableRow
                gridAutoColumns="250px 1fr 1fr"
                mobileGridAutoColumns="100px 1fr 1fr"
              >
                <TableCell>
                  <div ref={fetchMoreRef} style={{ height: '1px' }} />
                </TableCell>
                <TableCell></TableCell>
                <TableCell></TableCell>
              </TableRow>
            )}
          </Table>
        </StyledTableContainer>
      </Section.Root>
    </SettingsSectionAnchor>
  );
};
