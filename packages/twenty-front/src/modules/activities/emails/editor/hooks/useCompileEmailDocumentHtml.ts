import { useApolloClient } from '@apollo/client/react';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { COMPILE_EMAIL_DOCUMENT_HTML } from '@/activities/emails/graphql/metadata-queries/compileEmailDocumentHtml';
import {
  type CompileEmailDocumentHtmlQuery,
  type CompileEmailDocumentHtmlQueryVariables,
} from '~/generated-metadata/graphql';

export const useCompileEmailDocumentHtml = () => {
  const apolloClient = useApolloClient();

  const compileEmailDocumentHtmlOrThrow = async (
    body: string,
  ): Promise<string> => {
    const { data } = await apolloClient.query<
      CompileEmailDocumentHtmlQuery,
      CompileEmailDocumentHtmlQueryVariables
    >({
      query: COMPILE_EMAIL_DOCUMENT_HTML,
      variables: { body, shouldPrettify: true },
      fetchPolicy: 'no-cache',
    });

    if (!isDefined(data)) {
      throw new CustomError(
        'compileEmailDocumentHtml returned no data',
        'COMPILE_EMAIL_DOCUMENT_HTML_NO_DATA',
      );
    }

    return data.compileEmailDocumentHtml.html;
  };

  return { compileEmailDocumentHtmlOrThrow };
};
