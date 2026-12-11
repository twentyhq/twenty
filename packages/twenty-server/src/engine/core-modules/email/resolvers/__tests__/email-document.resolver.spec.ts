import { buildHtmlModeEmailDocument } from 'twenty-shared/utils';

import { EmailDocumentResolver } from 'src/engine/core-modules/email/resolvers/email-document.resolver';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

const resolver = new EmailDocumentResolver();

describe('EmailDocumentResolver.compileEmailDocumentHtml', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  it('compiles an email document to HTML', async () => {
    const { html } = await resolver.compileEmailDocumentHtml(
      JSON.stringify(buildHtmlModeEmailDocument('<p>Designed</p>')),
      false,
    );

    expect(html).toContain('<p>Designed</p>');
  });

  it('rejects a body that is not an email document', async () => {
    await expect(
      resolver.compileEmailDocumentHtml(
        JSON.stringify({ type: 'doc', content: [{ type: 'table' }] }),
        false,
      ),
    ).rejects.toBeInstanceOf(UserInputError);
  });
});
