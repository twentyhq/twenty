import {
  type LogicFunctionManifest,
  type ServerRouteDispatchResult,
  type ServerRouteTriggerSettings,
} from 'twenty-shared/application';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
} from 'twenty-shared/logic-function';
import { type LogicFunctionHttpResponse } from 'twenty-shared/types';

export type LogicFunctionHandler<TPayload = never> = (
  payload: TPayload,
  context: LogicFunctionExecutionContext,
) => unknown;

export type LogicFunctionJobFailureHandler<TPayload = never> = (
  failure: LogicFunctionJobFailure<TPayload>,
  context: LogicFunctionExecutionContext,
) => unknown;

// A resolver attached to `serverRouteTriggerSettings` runs in the owner workspace and is the single
// point of authorization: the URL only carries the resolver's universalIdentifier. Returning a
// dispatch result enqueues the target, returning a `Response` answers the caller synchronously
// instead, for providers whose webhook URL requires a handshake reply.
export type ServerRouteResolverResult =
  | ServerRouteDispatchResult
  | LogicFunctionHttpResponse;

export type ServerRouteResolverHandler<TPayload = never> = (
  payload: TPayload,
  context: LogicFunctionExecutionContext,
) => ServerRouteResolverResult | Promise<ServerRouteResolverResult>;

type LogicFunctionConfigBase = Omit<
  LogicFunctionManifest,
  | 'sourceHandlerPath'
  | 'builtHandlerPath'
  | 'builtHandlerChecksum'
  | 'handlerName'
  | 'jobFailureHandlerName'
  | 'usesSdkClientCore'
  | 'serverRouteTriggerSettings'
> & {
  onJobFailure?: LogicFunctionJobFailureHandler;
};

export type LogicFunctionConfig = LogicFunctionConfigBase &
  (
    | {
        serverRouteTriggerSettings?: undefined;
        handler: LogicFunctionHandler;
      }
    | {
        serverRouteTriggerSettings: ServerRouteTriggerSettings;
        handler: ServerRouteResolverHandler;
      }
  );
