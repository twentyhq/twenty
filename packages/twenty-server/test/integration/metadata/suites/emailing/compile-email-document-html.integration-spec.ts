import gql from 'graphql-tag';
import { buildHtmlModeEmailDocument } from 'twenty-shared/utils';

import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

const compileEmailDocumentHtml = ({
  body,
  token,
}: {
  body: unknown;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        query CompileEmailDocumentHtml($body: String!) {
          compileEmailDocumentHtml(body: $body) {
            html
          }
        }
      `,
      variables: { body: JSON.stringify(body) },
    },
    token,
  );

describe('compileEmailDocumentHtml', () => {
  it('should compile an email document for a member session', async () => {
    const response = await compileEmailDocumentHtml({
      body: buildHtmlModeEmailDocument('<p>Designed</p>'),
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.compileEmailDocumentHtml.html).toContain(
      '<p>Designed</p>',
    );
  });

  it('should reject a body that is not an email document', async () => {
    const response = await compileEmailDocumentHtml({
      body: { type: 'doc', content: [{ type: 'table' }] },
    });

    expect(response.body.data).toBeNull();
    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('should refuse an API key', async () => {
    const response = await compileEmailDocumentHtml({
      body: buildHtmlModeEmailDocument('<p>Designed</p>'),
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(response.body.data).toBeNull();
    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });
});
