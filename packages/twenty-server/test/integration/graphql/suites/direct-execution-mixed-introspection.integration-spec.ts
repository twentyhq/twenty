import gql from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

describe('direct execution of a query mixing introspection and workspace fields', () => {
  it('should return both the introspection and the workspace results', async () => {
    const response = await makeGraphqlApiRequest({
      query: gql`
        query {
          __schema {
            queryType {
              name
            }
          }
          companies(first: 1) {
            edges {
              node {
                id
              }
            }
          }
        }
      `,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.__schema).toEqual({
      queryType: { name: 'Query' },
    });
    expect(response.body.data.companies.edges).toEqual(expect.any(Array));
  });
});
