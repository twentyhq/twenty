import { type Response } from 'twenty-sdk/logic-function';

import { type GoogleChatEventsDispatchPayload } from 'src/logic-functions/types/google-chat-events-dispatch-payload.type';

export type GoogleChatEventsResolverResult =
  | Response
  | {
      workspaceId: string;
      targetLogicFunctionUniversalIdentifier: string;
      payload: GoogleChatEventsDispatchPayload;
      response: Response;
    };
