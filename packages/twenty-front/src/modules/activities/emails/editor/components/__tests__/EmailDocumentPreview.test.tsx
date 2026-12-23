import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { render, screen, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';

import { EmailDocumentPreview } from '@/activities/emails/editor/components/EmailDocumentPreview';
import { COMPILE_EMAIL_DOCUMENT_HTML } from '@/activities/emails/graphql/metadata-queries/compileEmailDocumentHtml';

const BODY = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
});

const renderPreview = (
  result:
    | { data: { compileEmailDocumentHtml: { html: string } } }
    | { errors: GraphQLError[] },
) =>
  render(
    <I18nProvider i18n={i18n}>
      <MockedProvider
        mocks={[
          {
            request: {
              query: COMPILE_EMAIL_DOCUMENT_HTML,
              variables: { body: BODY },
            },
            result,
          },
        ]}
      >
        <EmailDocumentPreview body={BODY} minHeight={0} device="desktop" />
      </MockedProvider>
    </I18nProvider>,
  );

describe('EmailDocumentPreview', () => {
  it('renders the compiled email', async () => {
    renderPreview({
      data: { compileEmailDocumentHtml: { html: '<p>Hi there</p>' } },
    });

    await waitFor(() =>
      expect(screen.getByTitle('Email preview')).toHaveAttribute(
        'srcdoc',
        expect.stringContaining('Hi there'),
      ),
    );
  });

  it('says so when the email cannot be compiled', async () => {
    renderPreview({ errors: [new GraphQLError('Invalid email document')] });

    expect(
      await screen.findByText("This email can't be previewed."),
    ).toBeInTheDocument();
  });
});
