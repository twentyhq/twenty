import gql from 'graphql-tag';

export const COMPILE_EMAIL_DOCUMENT_HTML = gql`
  query CompileEmailDocumentHtml($body: String!, $shouldPrettify: Boolean) {
    compileEmailDocumentHtml(body: $body, shouldPrettify: $shouldPrettify) {
      html
    }
  }
`;
