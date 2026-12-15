import { useApolloAdminClient } from '@/settings/admin-panel/apollo/hooks/useApolloAdminClient';
import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_ADMIN_SECTION_IDS } from '@/settings/admin-panel/constants/SettingsAdminSectionIds';
import { SETTINGS_ADMIN_TABS } from '@/settings/admin-panel/constants/SettingsAdminTabs';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { IconChevronRight } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { GetServerAdminsDocument } from '~/generated-admin/graphql';
import { useLingui } from '@lingui/react/macro';

const SERVER_ADMINS_GRID_TEMPLATE_COLUMNS = '1fr 2fr 1fr 36px';

const StyledEmptyState = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  padding: ${themeCssVariables.spacing[4]} 0;
`;

const ADMINISTRATORS_SECTION =
  SETTINGS_ADMIN_PAGE.tabs[SETTINGS_ADMIN_TABS.GENERAL].sections[
    SETTINGS_ADMIN_SECTION_IDS.ADMINISTRATORS
  ];

export const SettingsAdminServerAdmins = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const apolloAdminClient = useApolloAdminClient();
  const { hasRequiredAccess } = useSettingsRequiredAccess();
  const canSeeAdministrators = hasRequiredAccess(ADMINISTRATORS_SECTION);

  const { data, loading, error } = useQuery(GetServerAdminsDocument, {
    client: apolloAdminClient,
    skip: !canSeeAdministrators,
  });

  const serverAdmins = data?.getServerAdmins ?? [];

  if (!canSeeAdministrators) {
    return null;
  }

  return (
    <SettingsSectionAnchor
      sectionId={SETTINGS_ADMIN_SECTION_IDS.ADMINISTRATORS}
    >
      <Section.Root>
        <Section.Header
          title={t(ADMINISTRATORS_SECTION.label)}
          description={t`Users with server-level access. Open a user to grant or revoke access; use the search below to find anyone.`}
        />
        {loading ? (
          <SettingsSectionSkeletonLoader />
        ) : error ? (
          <StyledEmptyState>{t`Failed to load server administrators.`}</StyledEmptyState>
        ) : serverAdmins.length === 0 ? (
          <StyledEmptyState>{t`No server administrators found.`}</StyledEmptyState>
        ) : (
          <Table>
            <TableRow gridTemplateColumns={SERVER_ADMINS_GRID_TEMPLATE_COLUMNS}>
              <TableHeader>{t`Administrator`}</TableHeader>
              <TableHeader>{t`Admin panel`}</TableHeader>
              <TableHeader>{t`Impersonation`}</TableHeader>
              <TableHeader />
            </TableRow>
            <TableBody padding={`${themeCssVariables.spacing[2]} 0 0`}>
              {serverAdmins.map((admin) => {
                const adminLabel =
                  `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
                  admin.email;

                return (
                  <TableRow
                    key={admin.id}
                    gridTemplateColumns={SERVER_ADMINS_GRID_TEMPLATE_COLUMNS}
                    to={getSettingsPath(SettingsPath.AdminPanelUserDetail, {
                      userId: admin.id,
                    })}
                  >
                    <TableCell
                      color={themeCssVariables.font.color.primary}
                      overflow="hidden"
                    >
                      <OverflowingTextWithTooltip text={adminLabel} />
                    </TableCell>
                    <TableCell>
                      {admin.canAccessFullAdminPanel ? t`Yes` : '—'}
                    </TableCell>
                    <TableCell>{admin.canImpersonate ? t`Yes` : '—'}</TableCell>
                    <TableCell align="center">
                      <IconChevronRight
                        size={theme.icon.size.md}
                        stroke={theme.icon.stroke.sm}
                        color={theme.font.color.tertiary}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section.Root>
    </SettingsSectionAnchor>
  );
};
