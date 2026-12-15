import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { canManageFeatureFlagsState } from '@/client-config/states/canManageFeatureFlagsState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useApolloAdminClient } from '@/settings/admin-panel/apollo/hooks/useApolloAdminClient';
import { SettingsAdminServerAdmins } from '@/settings/admin-panel/components/SettingsAdminServerAdmins';
import { SettingsAdminVersionContainer } from '@/settings/admin-panel/components/SettingsAdminVersionContainer';
import { getAdminPanelTopWorkspaceGroups } from '@/settings/admin-panel/utils/getAdminPanelTopWorkspaceGroups';
import { getAdminWorkspaceLabel } from '@/settings/admin-panel/utils/getAdminWorkspaceLabel';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getWorkspaceAvatarColorSeed } from '@/workspace/utils/getWorkspaceAvatarColorSeed';
import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { useDebounce } from 'use-debounce';

import { currentUserState } from '@/auth/states/currentUserState';
import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_ADMIN_SECTION_IDS } from '@/settings/admin-panel/constants/SettingsAdminSectionIds';
import { SETTINGS_ADMIN_TABS } from '@/settings/admin-panel/constants/SettingsAdminTabs';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import { Section } from 'twenty-ui/components/layout';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { IconChevronRight } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import {
  AdminPanelRecentUsersDocument,
  AdminPanelTopWorkspacesDocument,
} from '~/generated-admin/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';
import { useLingui } from '@lingui/react/macro';

const StyledEmptyState = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  padding: ${themeCssVariables.spacing[4]} 0;
`;

const StyledSearchInputContainer = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const RECENT_USERS_GRID_TEMPLATE_COLUMNS = '1fr 2fr 1fr 36px';
const TOP_WORKSPACES_GRID_TEMPLATE_COLUMNS = '2fr 1fr 36px';

const GENERAL_SECTIONS =
  SETTINGS_ADMIN_PAGE.tabs[SETTINGS_ADMIN_TABS.GENERAL].sections;
const ABOUT_SECTION = GENERAL_SECTIONS[SETTINGS_ADMIN_SECTION_IDS.ABOUT];
const RECENT_USERS_SECTION =
  GENERAL_SECTIONS[SETTINGS_ADMIN_SECTION_IDS.RECENT_USERS];
const TOP_WORKSPACES_SECTION =
  GENERAL_SECTIONS[SETTINGS_ADMIN_SECTION_IDS.TOP_WORKSPACES];

export const SettingsAdminGeneral = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatNumber } = useNumberFormat();
  const apolloAdminClient = useApolloAdminClient();
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [debouncedUserSearchTerm] = useDebounce(userSearchTerm, 300);

  const [workspaceSearchTerm, setWorkspaceSearchTerm] = useState('');
  const [debouncedWorkspaceSearchTerm] = useDebounce(workspaceSearchTerm, 300);

  const currentUser = useAtomStateValue(currentUserState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const canAccessFullAdminPanel = currentUser?.canAccessFullAdminPanel;
  const canImpersonate = currentUser?.canImpersonate;
  const canManageFeatureFlags = useAtomStateValue(canManageFeatureFlagsState);
  const { hasRequiredAccess } = useSettingsRequiredAccess();

  const { data: recentUsersData, loading: isLoadingUsers } = useQuery(
    AdminPanelRecentUsersDocument,
    {
      client: apolloAdminClient,
      variables: { searchTerm: debouncedUserSearchTerm },
      skip: !canImpersonate && !canAccessFullAdminPanel,
    },
  );

  const { data: topWorkspacesData, loading: isLoadingWorkspaces } = useQuery(
    AdminPanelTopWorkspacesDocument,
    {
      client: apolloAdminClient,
      variables: { searchTerm: debouncedWorkspaceSearchTerm },
      skip: !hasRequiredAccess(TOP_WORKSPACES_SECTION),
    },
  );

  const recentUsers = recentUsersData?.adminPanelRecentUsers ?? [];
  const workspaceGroups = getAdminPanelTopWorkspaceGroups({
    topWorkspaces: topWorkspacesData?.adminPanelTopWorkspaces ?? [],
    currentWorkspace,
    searchTerm: debouncedWorkspaceSearchTerm,
  });

  return (
    <>
      {hasRequiredAccess(ABOUT_SECTION) && (
        <SettingsSectionAnchor sectionId={SETTINGS_ADMIN_SECTION_IDS.ABOUT}>
          <Section.Root>
            <Section.Header
              title={t(ABOUT_SECTION.label)}
              description={t`Version of the application`}
            />
            <SettingsAdminVersionContainer />
          </Section.Root>
        </SettingsSectionAnchor>
      )}
      <SettingsAdminServerAdmins />

      {(canImpersonate || canAccessFullAdminPanel) && (
        <SettingsSectionAnchor
          sectionId={SETTINGS_ADMIN_SECTION_IDS.RECENT_USERS}
        >
          <Section.Root>
            <Section.Header
              title={t(RECENT_USERS_SECTION.label)}
              description={
                canManageFeatureFlags
                  ? t`Last 10 users created. Click to manage feature flags or impersonate.`
                  : t`Last 10 users created. Click to impersonate.`
              }
            />
            <StyledSearchInputContainer>
              <SettingsTextInput
                instanceId="admin-panel-user-search"
                value={userSearchTerm}
                onChange={setUserSearchTerm}
                placeholder={t`Search by name, email, or user ID...`}
                fullWidth
              />
            </StyledSearchInputContainer>
            {isLoadingUsers ? (
              <SettingsSectionSkeletonLoader />
            ) : recentUsers.length === 0 ? (
              <StyledEmptyState>
                {t`No users found matching your search criteria.`}
              </StyledEmptyState>
            ) : (
              <Table>
                <TableRow
                  gridTemplateColumns={RECENT_USERS_GRID_TEMPLATE_COLUMNS}
                >
                  <TableHeader>{t`Name`}</TableHeader>
                  <TableHeader>{t`Email`}</TableHeader>
                  <TableHeader>{t`Workspace`}</TableHeader>
                  <TableHeader />
                </TableRow>
                <TableBody padding={`${themeCssVariables.spacing[2]} 0 0`}>
                  {recentUsers.map((user) => (
                    <TableRow
                      key={user.id}
                      gridTemplateColumns={RECENT_USERS_GRID_TEMPLATE_COLUMNS}
                      to={getSettingsPath(SettingsPath.AdminPanelUserDetail, {
                        userId: user.id,
                      })}
                    >
                      <TableCell
                        color={themeCssVariables.font.color.primary}
                        gap={themeCssVariables.spacing[2]}
                        overflow="hidden"
                      >
                        <Avatar
                          src={getAbsoluteImageUrl(user.avatarUrl)}
                          name={
                            `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
                            user.email
                          }
                          colorSeed={user.id}
                          size="md"
                          shape="circle"
                        />
                        <OverflowingTextWithTooltip
                          text={
                            `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
                            '\u2014'
                          }
                        />
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell
                        gap={themeCssVariables.spacing[2]}
                        overflow="hidden"
                      >
                        {user.workspaceId ? (
                          <>
                            <Avatar
                              src={getAbsoluteImageUrl(user.workspaceLogo)}
                              name={user.workspaceName || ''}
                              colorSeed={getWorkspaceAvatarColorSeed(
                                user.workspaceName,
                              )}
                              size="sm"
                            />
                            <OverflowingTextWithTooltip
                              text={user.workspaceName || '\u2014'}
                            />
                          </>
                        ) : (
                          '\u2014'
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <IconChevronRight
                          size={theme.icon.size.md}
                          stroke={theme.icon.stroke.sm}
                          color={theme.font.color.tertiary}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section.Root>
        </SettingsSectionAnchor>
      )}

      {hasRequiredAccess(TOP_WORKSPACES_SECTION) && (
        <SettingsSectionAnchor
          sectionId={SETTINGS_ADMIN_SECTION_IDS.TOP_WORKSPACES}
        >
          <Section.Root>
            <Section.Header
              title={t(TOP_WORKSPACES_SECTION.label)}
              description={t`Top 10 workspaces by number of users`}
            />
            <StyledSearchInputContainer>
              <SettingsTextInput
                instanceId="admin-panel-workspace-search"
                value={workspaceSearchTerm}
                onChange={setWorkspaceSearchTerm}
                placeholder={t`Search by workspace name, subdomain, or ID...`}
                fullWidth
              />
            </StyledSearchInputContainer>
            {isLoadingWorkspaces ? (
              <SettingsSectionSkeletonLoader />
            ) : workspaceGroups.length === 0 ? (
              <StyledEmptyState>
                {t`No workspaces found matching your search criteria.`}
              </StyledEmptyState>
            ) : (
              <Table>
                <TableRow
                  gridTemplateColumns={TOP_WORKSPACES_GRID_TEMPLATE_COLUMNS}
                >
                  <TableHeader>{t`Workspace`}</TableHeader>
                  <TableHeader align="right">{t`Users`}</TableHeader>
                  <TableHeader />
                </TableRow>
                {workspaceGroups.map((workspaces, groupIndex) => (
                  <TableBody
                    key={workspaces[0].id}
                    padding={`${themeCssVariables.spacing[1]} 0`}
                    hasTopBorder={groupIndex > 0}
                  >
                    {workspaces.map((workspace) => (
                      <TableRow
                        key={workspace.id}
                        gridTemplateColumns={
                          TOP_WORKSPACES_GRID_TEMPLATE_COLUMNS
                        }
                        to={getSettingsPath(
                          SettingsPath.AdminPanelWorkspaceDetail,
                          { workspaceId: workspace.id },
                        )}
                      >
                        <TableCell
                          color={themeCssVariables.font.color.primary}
                          gap={themeCssVariables.spacing[2]}
                          overflow="hidden"
                        >
                          <Avatar
                            src={getAbsoluteImageUrl(workspace.logoUrl)}
                            name={workspace.name || ''}
                            colorSeed={getWorkspaceAvatarColorSeed(
                              workspace.name,
                            )}
                            size="md"
                          />
                          <OverflowingTextWithTooltip
                            text={getAdminWorkspaceLabel(workspace)}
                          />
                        </TableCell>
                        <TableCell align="right">
                          {formatNumber(workspace.totalUsers)}
                        </TableCell>
                        <TableCell align="center">
                          <IconChevronRight
                            size={theme.icon.size.md}
                            stroke={theme.icon.stroke.sm}
                            color={theme.font.color.tertiary}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                ))}
              </Table>
            )}
          </Section.Root>
        </SettingsSectionAnchor>
      )}
    </>
  );
};
