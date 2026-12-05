import { defineLogicFunction } from 'twenty-sdk/define';

import {
  SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { type ShowViewInput } from 'src/logic-functions/types/show-view-input.type';

// The card loads the view with the reader's access, which this function does not have
export const showViewHandler = async (
  input: ShowViewInput,
): Promise<ShowViewInput> => input;

export default defineLogicFunction({
  universalIdentifier: SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'show-view',
  description:
    "Shows a view's records as a table card, with the view's columns, filters, search and sorts, as the reader is allowed to see them. Use it when the user wants to see records rather than read about them.",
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
