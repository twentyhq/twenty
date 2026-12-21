import { defineLogicFunction } from 'twenty-sdk/define';
import { kv } from 'twenty-sdk/logic-function';

import { DISMISS_VIEW_FIELDS_SUGGESTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { VIEW_FIELDS_SUGGESTION_DISMISSED_KEY } from 'src/constants/view-fields-suggestion';

const handler = async (): Promise<void> => {
  await kv.set(VIEW_FIELDS_SUGGESTION_DISMISSED_KEY, { isDismissed: true });
};

export default defineLogicFunction({
  universalIdentifier:
    DISMISS_VIEW_FIELDS_SUGGESTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'dismiss-view-fields-suggestion',
  description:
    'Hides the suggestion to show the last contact columns, for the whole workspace. Started by the "Hide suggestion" button in the app settings.',
  timeoutSeconds: 30,
  handler,
});
