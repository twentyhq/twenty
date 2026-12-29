import { isProfileGraphqlRequest } from 'src/engine/core-modules/application/application-oauth/utils/is-profile-graphql-request.util';

const post = (query: unknown) =>
  isProfileGraphqlRequest({
    method: 'POST',
    originalUrl: '/metadata',
    body: { query },
  });

describe('isProfileGraphqlRequest', () => {
  it.each([
    '{ currentUser { id firstName lastName email locale } }',
    'query Me { __typename me: currentUser { ...Profile } } fragment Profile on User { email __typename }',
  ])('should accept a query limited to the profile: %s', (query) => {
    expect(post(query)).toBe(true);
  });

  it.each([
    '{ currentUser { id workspaceMembers { id } } }',
    '{ currentUser { id currentUserWorkspace { id } } }',
    '{ currentUser { id } currentWorkspace { id } }',
    '{ currentUser { email: canImpersonate } }',
    '{ currentUser { ...Leak } } fragment Leak on User { workspaceMember { id } }',
    'query Me { currentUser { id } } query Other { currentWorkspace { id } }',
    'mutation { deleteUser { id } }',
    '{ __schema { types { name } } }',
  ])('should refuse a query that reads anything else: %s', (query) => {
    expect(post(query)).toBe(false);
  });

  it.each([undefined, '', '{ currentUser {', ['{ currentUser { id } }']])(
    'should refuse a body without a valid query: %p',
    (query) => {
      expect(post(query)).toBe(false);
    },
  );

  it('should refuse a batch and a missing body', () => {
    const query = '{ currentUser { id } }';

    expect(
      isProfileGraphqlRequest({
        method: 'POST',
        originalUrl: '/metadata',
        body: [{ query }],
      }),
    ).toBe(false);
    expect(
      isProfileGraphqlRequest({
        method: 'POST',
        originalUrl: '/metadata',
        body: undefined,
      }),
    ).toBe(false);
  });

  it('should refuse a GET, which runs the query of its URL', () => {
    expect(
      isProfileGraphqlRequest({
        method: 'GET',
        originalUrl: '/metadata',
        body: { query: '{ currentUser { id } }' },
      }),
    ).toBe(false);
  });

  it.each(['/graphql', '/rest/metadata/objects', '/mcp', '/metadata/other'])(
    'should refuse %s, even with a profile query as body',
    (originalUrl) => {
      expect(
        isProfileGraphqlRequest({
          method: 'POST',
          originalUrl,
          body: { query: '{ currentUser { id } }' },
        }),
      ).toBe(false);
    },
  );
});
