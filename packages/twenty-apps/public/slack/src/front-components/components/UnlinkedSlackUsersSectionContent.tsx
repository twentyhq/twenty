import { isDefined } from 'twenty-sdk/utils';

import { SlackSettingsCenteredState } from 'src/front-components/components/SlackSettingsCenteredState';
import { SlackSettingsRowsSkeleton } from 'src/front-components/components/SlackSettingsRowsSkeleton';
import { UnlinkedSlackUsersList } from 'src/front-components/components/UnlinkedSlackUsersList';
import { type SlackResolvedUser } from 'src/logic-functions/types/slack-resolved-user.type';

type UnlinkedSlackUsersSectionContentProps = {
  unlinkedSlackUsers: SlackResolvedUser[];
  hasMore: boolean;
  isLoading: boolean;
  hasLoaded: boolean;
  errorMessage: string | undefined;
  onLinkSaved: () => void;
};

export const UnlinkedSlackUsersSectionContent = ({
  unlinkedSlackUsers,
  hasMore,
  isLoading,
  hasLoaded,
  errorMessage,
  onLinkSaved,
}: UnlinkedSlackUsersSectionContentProps) => {
  if (!hasLoaded) {
    return <SlackSettingsRowsSkeleton />;
  }

  if (isLoading && unlinkedSlackUsers.length === 0) {
    return (
      <SlackSettingsCenteredState>
        Loading unlinked Slack users…
      </SlackSettingsCenteredState>
    );
  }

  if (isDefined(errorMessage)) {
    return (
      <SlackSettingsCenteredState>{errorMessage}</SlackSettingsCenteredState>
    );
  }

  return (
    <UnlinkedSlackUsersList
      unlinkedSlackUsers={unlinkedSlackUsers}
      hasMore={hasMore}
      onLinkSaved={onLinkSaved}
    />
  );
};
