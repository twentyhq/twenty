import { isString } from '@sniptt/guards';

import { type AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';

export const parseViewIdRestRequest = (
  request: AuthenticatedRequest,
): string | undefined => {
  const viewId = request.query.view_id;

  return isString(viewId) ? viewId : undefined;
};
