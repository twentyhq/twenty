import { TeamsConnectorRequestError } from 'src/features/chat/logic-functions/types/teams-connector-request-error';
import { toErrorMessage } from 'src/utils/to-error-message';

export const getTeamsChannelPostErrorMessage = (error: unknown): string => {
  if (!(error instanceof TeamsConnectorRequestError)) {
    return toErrorMessage(error);
  }

  switch (error.status) {
    case 403:
      return 'The Twenty app is not in the team that owns this channel. Add the Twenty app to the team in Teams, then try again.';
    case 404:
      return 'Teams could not find this channel. Check the channel link, or copy it again from Teams.';
    default:
      return error.message;
  }
};
