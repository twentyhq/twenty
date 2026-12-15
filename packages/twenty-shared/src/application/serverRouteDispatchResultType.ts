import { type LogicFunctionHttpResponse } from '@/types/LogicFunctionResponse';

export type ServerRouteDispatchResult = {
  workspaceId: string;
  targetLogicFunctionUniversalIdentifier: string;
  payload?: object;
  acknowledgement?: LogicFunctionHttpResponse;
};
