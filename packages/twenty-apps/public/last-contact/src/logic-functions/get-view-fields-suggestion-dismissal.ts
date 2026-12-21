import { defineLogicFunction } from 'twenty-sdk/define';
import { kv } from 'twenty-sdk/logic-function';

import { GET_VIEW_FIELDS_SUGGESTION_DISMISSAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  VIEW_FIELDS_SUGGESTION_DISMISSAL_ROUTE_PATH,
  VIEW_FIELDS_SUGGESTION_DISMISSED_KEY,
} from 'src/constants/view-fields-suggestion';
import { type ViewFieldsSuggestionDismissal } from 'src/types/view-fields-suggestion-dismissal';

const handler = async (): Promise<ViewFieldsSuggestionDismissal> => {
  const dismissal = await kv.get<ViewFieldsSuggestionDismissal>(
    VIEW_FIELDS_SUGGESTION_DISMISSED_KEY,
  );

  return { isDismissed: dismissal?.isDismissed === true };
};

export default defineLogicFunction({
  universalIdentifier:
    GET_VIEW_FIELDS_SUGGESTION_DISMISSAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'get-view-fields-suggestion-dismissal',
  description:
    'Tells the app settings whether the suggestion to show the last contact columns was hidden.',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: {
    path: VIEW_FIELDS_SUGGESTION_DISMISSAL_ROUTE_PATH,
    httpMethod: 'GET',
    isAuthRequired: true,
  },
});
