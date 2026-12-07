import { parseViewIdRestRequest } from 'src/engine/api/rest/input-request-parsers/view-id-parser-utils/parse-view-id-rest-request.util';
import { type AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';

const buildRequest = (query: AuthenticatedRequest['query']) =>
  ({ query }) as AuthenticatedRequest;

describe('parseViewIdRestRequest', () => {
  it('should return undefined if view_id is missing', () => {
    expect(parseViewIdRestRequest(buildRequest({}))).toBeUndefined();
  });

  it('should return view_id when provided as string', () => {
    expect(
      parseViewIdRestRequest(
        buildRequest({ view_id: '20202020-e29b-41d4-a716-446655440000' }),
      ),
    ).toEqual('20202020-e29b-41d4-a716-446655440000');
  });

  it('should ignore a repeated view_id', () => {
    expect(
      parseViewIdRestRequest(buildRequest({ view_id: ['a', 'b'] })),
    ).toBeUndefined();
  });
});
