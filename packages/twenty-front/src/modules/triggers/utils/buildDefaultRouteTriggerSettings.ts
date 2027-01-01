import { HTTPMethod } from 'twenty-shared/types';

import { type TriggerRouteSettings } from '@/triggers/types/TriggerSettings';

export const buildDefaultRouteTriggerSettings = (
  path: string,
): TriggerRouteSettings => ({
  __typename: 'TriggerRouteSettings',
  path,
  httpMethods: [HTTPMethod.POST],
  isAuthRequired: false,
  forwardedRequestHeaders: null,
});
