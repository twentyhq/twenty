import { isNonEmptyString } from '@sniptt/guards';
import { enqueueSnackbar, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Callout, Section } from 'twenty-ui/components';
import { Tag, type TagColor } from 'twenty-ui/primitives/data-display';
import { Button } from 'twenty-ui/primitives/input';
import { Text } from 'twenty-ui/primitives/typography';

import { TeamsIdentity } from 'src/features/chat/front-components/TeamsIdentity';
import {
  TeamsTable,
  TeamsTableBody,
  TeamsTableCell,
  TeamsTableHeader,
  TeamsTableRow,
} from 'src/features/chat/front-components/TeamsSettingsTable';
import { useRemoveTeamsUserLink } from 'src/features/chat/front-components/hooks/use-remove-teams-user-link';
import { useTeamsUserLinks } from 'src/features/chat/front-components/hooks/use-teams-user-links';
import { type TeamsUserLinkRecord } from 'src/features/chat/front-components/types/teams-user-link-record.type';
import { TEAMS_USER_LINK_SOURCE } from 'src/features/chat/logic-functions/constants/teams-user-link-source';
import { type TeamsUserLinkSource } from 'src/features/chat/logic-functions/types/teams-user-link-source.type';

const SOURCE_TAG_COLORS: Record<TeamsUserLinkSource, TagColor> = {
  [TEAMS_USER_LINK_SOURCE.AUTO]: 'green',
  [TEAMS_USER_LINK_SOURCE.MANUAL]: 'blue',
};

const LINKS_GRID_TEMPLATE_COLUMNS = 'minmax(0, 1fr) minmax(0, 1fr) 168px';

const MANAGED_LINKS_GRID_TEMPLATE_COLUMNS = `${LINKS_GRID_TEMPLATE_COLUMNS} 96px`;

const TeamsUserLinksContent = () => {
  const { t } = useTranslate();
  const {
    teamsUserLinks,
    isLoading,
    hasLoadError,
    canManageTeamsUserLinks,
    dropTeamsUserLink,
  } = useTeamsUserLinks();
  const { removeTeamsUserLink, removingLinkId } = useRemoveTeamsUserLink();

  const handleRemove = async (teamsUserLink: TeamsUserLinkRecord) => {
    const isRemoved = await removeTeamsUserLink(teamsUserLink.id);

    if (!isRemoved) {
      enqueueSnackbar({
        message: t('Could not remove the link. Please try again.'),
        variant: 'error',
      });

      return;
    }

    dropTeamsUserLink(teamsUserLink.id);
    enqueueSnackbar({ message: t('Link removed'), variant: 'success' });
  };

  const sourceLabels: Record<TeamsUserLinkSource, string> = {
    [TEAMS_USER_LINK_SOURCE.AUTO]: t('Matched on email'),
    [TEAMS_USER_LINK_SOURCE.MANUAL]: t('Set manually'),
  };

  if (isLoading) {
    return (
      <Text size="sm" color="tertiary">
        {t('Loading…')}
      </Text>
    );
  }

  if (hasLoadError) {
    return (
      <Callout
        role="alert"
        status="error"
        title={t('Could not load linked Teams accounts. Please try again.')}
      />
    );
  }

  if (teamsUserLinks.length === 0) {
    return (
      <Text size="sm" color="tertiary">
        {t('No Teams account is linked yet.')}
      </Text>
    );
  }

  const gridTemplateColumns = canManageTeamsUserLinks
    ? MANAGED_LINKS_GRID_TEMPLATE_COLUMNS
    : LINKS_GRID_TEMPLATE_COLUMNS;

  return (
    <TeamsTable>
      <TeamsTableRow gridTemplateColumns={gridTemplateColumns}>
        <TeamsTableHeader>{t('Teams account')}</TeamsTableHeader>
        <TeamsTableHeader>{t('Workspace member')}</TeamsTableHeader>
        <TeamsTableHeader>{t('Source')}</TeamsTableHeader>
        {canManageTeamsUserLinks && <TeamsTableHeader align="right" />}
      </TeamsTableRow>
      <TeamsTableBody role="list">
        {teamsUserLinks.map((teamsUserLink) => {
          const teamsAccountName = isNonEmptyString(teamsUserLink.name)
            ? teamsUserLink.name
            : t('Unnamed Teams account');

          return (
            <TeamsTableRow
              key={teamsUserLink.id}
              role="listitem"
              gridTemplateColumns={gridTemplateColumns}
            >
              <TeamsTableCell>
                <TeamsIdentity
                  name={teamsAccountName}
                  email={teamsUserLink.email}
                  colorSeed={
                    teamsUserLink.teamsUserAadObjectId ?? teamsUserLink.id
                  }
                />
              </TeamsTableCell>
              <TeamsTableCell>
                {isNonEmptyString(teamsUserLink.workspaceMemberName) ? (
                  <TeamsIdentity
                    name={teamsUserLink.workspaceMemberName}
                    email={teamsUserLink.workspaceMemberEmail}
                    colorSeed={
                      teamsUserLink.workspaceMemberId ?? teamsUserLink.id
                    }
                  />
                ) : (
                  <Text size="sm" color="tertiary">
                    {t('No workspace member')}
                  </Text>
                )}
              </TeamsTableCell>
              <TeamsTableCell>
                {isDefined(teamsUserLink.source) && (
                  <Tag color={SOURCE_TAG_COLORS[teamsUserLink.source]}>
                    {sourceLabels[teamsUserLink.source]}
                  </Tag>
                )}
              </TeamsTableCell>
              {canManageTeamsUserLinks && (
                <TeamsTableCell align="right">
                  <Button
                    type="button"
                    variant="ghost"
                    color="danger"
                    size="sm"
                    aria-label={t('Remove link for {name}', {
                      name: teamsAccountName,
                    })}
                    loading={removingLinkId === teamsUserLink.id}
                    disabled={isDefined(removingLinkId)}
                    onClick={() => handleRemove(teamsUserLink)}
                  >
                    {t('Remove')}
                  </Button>
                </TeamsTableCell>
              )}
            </TeamsTableRow>
          );
        })}
      </TeamsTableBody>
    </TeamsTable>
  );
};

export const TeamsUserLinksList = () => {
  const { t } = useTranslate();

  return (
    <Section.Root aria-label={t('Linked Teams accounts')}>
      <Section.Header
        title={t('Linked Teams accounts')}
        description={t(
          'Each Teams account below acts with the permissions of its workspace member.',
        )}
      />
      <TeamsUserLinksContent />
    </Section.Root>
  );
};
