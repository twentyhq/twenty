import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { type WorkspaceInfo } from '@/settings/admin-panel/types/WorkspaceInfo';
import { getUpgradeHealthStatusBadge } from '@/settings/admin-panel/utils/getUpgradeHealthStatusBadge';
import { getAdminWorkspaceLabel } from '@/settings/admin-panel/utils/getAdminWorkspaceLabel';
import { getWorkspaceSchemaName } from '@/settings/admin-panel/utils/getWorkspaceSchemaName';
import { SettingsAdminWorkspaceDataExportSection } from '@/settings/admin-panel/components/SettingsAdminWorkspaceDataExportSection';
import { SettingsTableCard } from '@/settings/components/SettingsTableCard';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { LinkChip } from '@/ui/navigation/link/components/LinkChip/LinkChip';
import { DEFAULT_WORKSPACE_LOGO } from '@/ui/navigation/navigation-drawer/constants/DefaultWorkspaceLogo';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { getWorkspaceAvatarColorSeed } from '@/workspace/utils/getWorkspaceAvatarColorSeed';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode, useContext } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import {
  formatUpgradeCommandName,
  getSettingsPath,
  isDefined,
} from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import {
  IconCalendar,
  IconHome,
  IconId,
  IconLink,
  IconStatusChange,
  IconUser,
} from 'twenty-ui/icon';
import { Status } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { type GetUpgradeStatusQuery } from '~/generated-admin/graphql';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';
import { formatDateTimeString } from '@/object-record/record-field/ui/utils/formatDateTimeString';
import { getWorkspaceUrl } from '~/utils/getWorkspaceUrl';

type SettingsAdminWorkspaceContentProps = {
  activeWorkspace: WorkspaceInfo | undefined;
  workspaceUpgradeStatus?: GetUpgradeStatusQuery['getUpgradeStatus'][number];
  workspaceInfoActions?: ReactNode;
};

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[10]};
`;

const StyledWorkspaceInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

export const SettingsAdminWorkspaceContent = ({
  activeWorkspace,
  workspaceUpgradeStatus,
  workspaceInfoActions,
}: SettingsAdminWorkspaceContentProps) => {
  const { t } = useLingui();
  const { formatNumber } = useNumberFormat();
  const { dateFormat, timeFormat, timeZone } = useContext(UserContext);
  const { localeCatalog } = useAtomStateValue(dateLocaleState);

  const formattedLastUpdated = formatDateTimeString({
    value: workspaceUpgradeStatus?.latestCommand?.createdAt,
    timeZone,
    dateFormat,
    timeFormat,
    localeCatalog: localeCatalog,
  });

  const upgradeHealthStatusBadge = getUpgradeHealthStatusBadge(
    workspaceUpgradeStatus?.health,
  );

  const workspaceInfoItems = [
    {
      Icon: IconHome,
      label: t`Name`,
      value: activeWorkspace?.id ? (
        <LinkChip
          to={getSettingsPath(SettingsPath.AdminPanelWorkspaceDetail, {
            workspaceId: activeWorkspace.id,
          })}
          startElement={
            <AvatarOrIcon
              name={activeWorkspace.name}
              colorSeed={getWorkspaceAvatarColorSeed(activeWorkspace.name)}
              src={getAbsoluteImageUrl(
                isNonEmptyString(activeWorkspace?.logo)
                  ? activeWorkspace?.logo
                  : DEFAULT_WORKSPACE_LOGO,
              )}
            />
          }
        >
          {getAdminWorkspaceLabel(activeWorkspace)}
        </LinkChip>
      ) : (
        (activeWorkspace?.name ?? '')
      ),
    },
    {
      Icon: IconId,
      label: t`ID`,
      value: activeWorkspace?.id,
    },
    {
      Icon: IconId,
      label: t`Schema name`,
      value: isDefined(activeWorkspace?.id)
        ? getWorkspaceSchemaName(activeWorkspace.id)
        : '',
    },
    {
      Icon: IconLink,
      label: t`URL`,
      value: activeWorkspace?.workspaceUrls
        ? getWorkspaceUrl(activeWorkspace.workspaceUrls)
        : '',
    },
    {
      Icon: IconUser,
      label: t`Members`,
      value: isDefined(activeWorkspace?.totalUsers)
        ? formatNumber(activeWorkspace.totalUsers)
        : activeWorkspace?.totalUsers,
    },
    {
      Icon: IconStatusChange,
      label: t`Status`,
      value: activeWorkspace?.activationStatus,
    },
    {
      Icon: IconCalendar,
      label: t`Created`,
      value: activeWorkspace?.createdAt
        ? new Date(activeWorkspace.createdAt).toLocaleDateString()
        : '',
    },
  ];

  if (!activeWorkspace) {
    return null;
  }

  return (
    <StyledContainer>
      <Section.Root>
        <Section.Header
          title={t`Workspace Info`}
          description={t`About this workspace`}
        />
        <StyledWorkspaceInfo>
          <SettingsTableCard
            items={workspaceInfoItems}
            gridAutoColumns="1fr 4fr"
          />
          {workspaceInfoActions}
        </StyledWorkspaceInfo>
      </Section.Root>
      {workspaceUpgradeStatus && (
        <Section.Root>
          <Section.Header
            title={t`Upgrade Status`}
            description={t`Workspace upgrade health`}
          />
          <SettingsTableCard
            items={[
              {
                Icon: IconStatusChange,
                label: t`Status`,
                value: (
                  <Status
                    color={upgradeHealthStatusBadge.color}
                    weight="medium"
                  >
                    {upgradeHealthStatusBadge.label}
                  </Status>
                ),
              },
              {
                Icon: IconId,
                label: t`Inferred version`,
                value: workspaceUpgradeStatus.inferredVersion ?? t`Unknown`,
              },
              {
                Icon: IconCalendar,
                label: t`Last command`,
                value: (
                  <OverflowingTextWithTooltip
                    text={
                      workspaceUpgradeStatus.latestCommand?.name
                        ? formatUpgradeCommandName(
                            workspaceUpgradeStatus.latestCommand.name,
                          )
                        : t`None`
                    }
                  />
                ),
              },
              {
                Icon: IconCalendar,
                label: t`Last updated`,
                value: isNonEmptyString(formattedLastUpdated)
                  ? formattedLastUpdated
                  : t`N/A`,
              },
              {
                Icon: IconStatusChange,
                label: t`Last command result`,
                value: workspaceUpgradeStatus.latestCommand?.status
                  ? workspaceUpgradeStatus.latestCommand.status === 'completed'
                    ? t`Completed`
                    : t`Failed`
                  : t`N/A`,
              },
              ...(workspaceUpgradeStatus.latestCommand?.errorMessage
                ? [
                    {
                      Icon: IconStatusChange,
                      label: t`Last error`,
                      value: (
                        <OverflowingTextWithTooltip
                          text={
                            workspaceUpgradeStatus.latestCommand.errorMessage
                          }
                          isTooltipMultiline
                        />
                      ),
                    },
                  ]
                : []),
            ]}
            gridAutoColumns="2fr 3fr"
          />
        </Section.Root>
      )}
      <SettingsAdminWorkspaceDataExportSection
        workspaceId={activeWorkspace.id}
        workspaceName={activeWorkspace.name}
      />
    </StyledContainer>
  );
};
