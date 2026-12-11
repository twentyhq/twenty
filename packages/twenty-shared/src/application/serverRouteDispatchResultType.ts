import { type LogicFunctionHttpResponse } from '@/types/LogicFunctionResponse';

export type ServerRouteDispatchResult = {
  workspaceId: string;
  targetLogicFunctionUniversalIdentifier: string;
  payload?: object;
  // Sent to the caller in place of the default acknowledgement, for providers that reject an unknown body
  response?: LogicFunctionHttpResponse;
};
