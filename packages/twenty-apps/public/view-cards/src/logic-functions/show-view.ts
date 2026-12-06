import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { VIEW_CARD_RECORD_LIMIT } from 'src/front-components/constants/view-card-record-limit';
import { fetchViewCardData } from 'src/front-components/utils/fetch-view-card-data.util';
import { type ShowViewInput } from 'src/logic-functions/types/show-view-input.type';
import { type ShowViewResult } from 'src/logic-functions/types/show-view-result.type';
import { buildShowViewResult } from 'src/logic-functions/utils/build-show-view-result.util';

// Clients without MCP Apps support show no card, so the model gets the rows the card displays
export const showViewHandler = async (
  { viewId }: ShowViewInput,
  { userWorkspaceId }: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<ShowViewResult> => {
  // Without a person behind the run the client falls back to the app's read-all role
  if (userWorkspaceId === null) {
    throw new Error('show-view must be called by a signed-in member');
  }

  const data = await fetchViewCardData({
    viewId,
    limit: VIEW_CARD_RECORD_LIMIT,
    metadataApiClient: new MetadataApiClient(),
    restApiClient: new RestApiClient(),
  });

  if (!isDefined(data)) {
    throw new Error(`View ${viewId} was not found`);
  }

  return buildShowViewResult(data);
};

export default defineLogicFunction({
  universalIdentifier: SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'show-view',
  description:
    "Shows a view's records as a table card, with the view's columns, filters, search and sorts, as the reader is allowed to see them, and returns the first records as text. Use it when the user wants to see records rather than read about them.",
  timeoutSeconds: 10,
  handler: showViewHandler,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        viewId: {
          type: 'string',
          format: 'uuid',
          description: 'Id of the view to show, as get_views returns it.',
        },
      },
      required: ['viewId'],
      additionalProperties: false,
    },
    frontComponentUniversalIdentifier:
      VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  },
});
