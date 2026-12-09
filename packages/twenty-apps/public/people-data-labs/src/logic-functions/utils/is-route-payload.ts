import { isObject } from '@sniptt/guards';
import { type RoutePayload } from 'twenty-sdk/define';

export const isRoutePayload = <TInput extends object, TBody extends object>(
  input: TInput | RoutePayload<TBody>,
): input is RoutePayload<TBody> => isObject(input) && 'requestContext' in input;
