import { useTranslate } from 'twenty-sdk/front-component';
import { Text } from 'twenty-ui/primitives/typography';

import {
  TeamsTable,
  TeamsTableBody,
  TeamsTableHeader,
  TeamsTableRow,
} from 'src/features/chat/front-components/TeamsSettingsTable';
import { UnlinkedTeamsUserRow } from 'src/features/chat/front-components/UnlinkedTeamsUserRow';
import { type TeamsUserSearchOption } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';

const UNLINKED_GRID_TEMPLATE_COLUMNS = 'minmax(0, 1fr) minmax(0, 1fr)';

type UnlinkedTeamsUsersListProps = {
  unlinkedTeamsUsers: TeamsUserSearchOption[];
  hasMore: boolean;
  onLinkSaved: () => void;
};

export const UnlinkedTeamsUsersList = ({
  unlinkedTeamsUsers,
  hasMore,
  onLinkSaved,
}: UnlinkedTeamsUsersListProps) => {
  const { t } = useTranslate();

  if (unlinkedTeamsUsers.length === 0) {
    return (
      <Text size="sm" color="tertiary">
        {hasMore
          ? t(
              'The organization directory is too large to scan in one pass. Find a specific person with the search below.',
            )
          : t('Everyone in the organization directory is linked.')}
      </Text>
    );
  }

  return (
    <TeamsTable>
      <TeamsTableRow gridTemplateColumns={UNLINKED_GRID_TEMPLATE_COLUMNS}>
        <TeamsTableHeader>{t('Teams user')}</TeamsTableHeader>
        <TeamsTableHeader>{t('Workspace member')}</TeamsTableHeader>
      </TeamsTableRow>
      <TeamsTableBody>
        {unlinkedTeamsUsers.map((teamsUser) => (
          <UnlinkedTeamsUserRow
            key={teamsUser.teamsUserAadObjectId}
            teamsUser={teamsUser}
            gridTemplateColumns={UNLINKED_GRID_TEMPLATE_COLUMNS}
            onLinkSaved={onLinkSaved}
          />
        ))}
        {hasMore && (
          <Text size="xs" color="tertiary">
            {t(
              'There may be more unlinked users. Link some of these first, or find a specific person with the search below.',
            )}
          </Text>
        )}
      </TeamsTableBody>
    </TeamsTable>
  );
};
