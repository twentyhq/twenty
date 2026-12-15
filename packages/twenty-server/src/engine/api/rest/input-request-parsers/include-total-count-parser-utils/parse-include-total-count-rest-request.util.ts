import { type AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';

export const parseIncludeTotalCountRestRequest = (
  request: Pick<AuthenticatedRequest, 'query'>,
): boolean => request.query.include_total_count !== 'false';
