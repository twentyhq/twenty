import gql from 'graphql-tag';

export const COMPILE_EMAIL_DOCUMENT_HTML = gql`
  query CompileEmailDocumentHtml($body: String!) {
    compileEmailDocumentHtml(body: $body) {
      html
    }
  }
`;
